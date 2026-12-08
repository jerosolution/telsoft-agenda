import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppSettings,
  AppState,
  BankVerifyStatus,
  Client,
  ClientCreditMetrics,
  ClientEvent,
  Employee,
  EmployeeMovement,
  Payment,
  PaymentMethod,
  PayrollClose,
  PayrollLine,
  ReconciliationState,
  Sale,
} from '../types/models';
import { addDaysISO, createSeedState, todayISO } from '../utils/seedData';
import {
  playAlertTone,
  playConfirmTone,
  playSoftChime,
  sendBrowserNotification,
} from '../utils/sound';

const STORAGE_KEY = 'telsoft_agenda_v1';

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function loadInitialState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as AppState;
    if (!Array.isArray(parsed.clients)) return createSeedState();
    return {
      ...createSeedState(),
      ...parsed,
      settings: { ...createSeedState().settings, ...(parsed.settings || {}) },
    };
  } catch {
    return createSeedState();
  }
}

export interface LiveAlerts {
  brokenPromises: ClientEvent[];
  pendingBankPayments: ClientEvent[];
  todayTasks: ClientEvent[];
  nearLimitClients: { client: Client; metrics: ClientCreditMetrics }[];
  totalCount: number;
  hasCritical: boolean;
}

interface StoreContextValue {
  state: AppState;
  alerts: LiveAlerts;
  testFlashActive: boolean;
  getClientMetrics: (clientId: string) => ClientCreditMetrics;
  getClientById: (clientId: string) => Client | undefined;
  addClient: (data: Omit<Client, 'id' | 'createdAt' | 'reconciliationStatus' | 'lastReconciledAt' | 'reconciledBalance' | 'reconciliationNotes'>) => Client;
  updateClient: (id: string, patch: Partial<Client>) => void;
  addSale: (data: { clientId: string; description: string; total: number; issueDate?: string; dueDate?: string }) => Sale;
  recordPayment: (data: {
    clientId: string;
    saleId?: string;
    amount: number;
    method: PaymentMethod;
    reference: string;
    date?: string;
    notes?: string;
  }) => Payment;
  addEvent: (data: Omit<ClientEvent, 'id' | 'createdAt'>) => ClientEvent;
  updateEvent: (id: string, patch: Partial<ClientEvent>) => void;
  completeEvent: (id: string) => void;
  postponeEvent: (id: string, daysOrDate: number | string) => void;
  resolveBankPayment: (
    eventId: string,
    resolution: Exclude<BankVerifyStatus, 'pendiente_banco'>,
    confirmedAmount?: number,
    note?: string
  ) => void;
  reconcileSale: (saleId: string, status: ReconciliationState, note?: string) => void;
  reconcilePayment: (paymentId: string, status: ReconciliationState, note?: string) => void;
  markClientReconciled: (
    clientId: string,
    status: ReconciliationState,
    reconciledBalance: number,
    notes: string
  ) => void;
  addEmployee: (data: Omit<Employee, 'id' | 'active'>) => void;
  updateEmployee: (id: string, patch: Partial<Employee>) => void;
  addStaffMovement: (data: Omit<EmployeeMovement, 'id'>) => { ok: boolean; error?: string };
  deleteStaffMovement: (id: string) => void;
  computePayroll: (period: string) => {
    isClosed: boolean;
    closedRecord?: PayrollClose;
    lines: PayrollLine[];
    totals: PayrollClose['totals'];
  };
  closePayrollPeriod: (period: string, notes: string) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  importBackup: (jsonText: string) => { ok: boolean; error?: string };
  resetToSeed: () => void;
  triggerTestSoundAndLight: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadInitialState());
  const [testFlashActive, setTestFlashActive] = useState(false);
  const startupPlayedRef = useRef(false);

  // Guardar automáticamente en localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota error
    }
  }, [state]);

  const mutate = (updater: (prev: AppState) => AppState) => {
    setState((prev) => ({
      ...updater(prev),
      lastSavedAt: new Date().toISOString(),
    }));
  };

  const getClientById = (clientId: string) => state.clients.find((c) => c.id === clientId);

  const metricsMap = useMemo(() => {
    const today = todayISO();
    const map = new Map<string, ClientCreditMetrics>();
    for (const c of state.clients) {
      const cSales = state.sales.filter((s) => s.clientId === c.id);
      let totalDebt = 0;
      let overdueAmount = 0;
      let overdueCount = 0;
      for (const s of cSales) {
        const rem = Math.max(0, s.total - (s.paidAmount || 0));
        if (rem <= 0) continue;
        totalDebt += rem;
        if (s.dueDate < today) {
          overdueAmount += rem;
          overdueCount += 1;
        }
      }
      const limit = Math.max(0, Number(c.creditLimit || 0));
      const availableCredit = Math.max(0, limit - totalDebt);
      const utilizationPct =
        limit > 0 ? Math.round((totalDebt / limit) * 100) : totalDebt > 0 ? 100 : 0;
      const isNearLimit = utilizationPct >= 90;

      let status: 'habilitado' | 'alerta' | 'bloqueado' = 'habilitado';
      if (overdueCount > 0 || (limit > 0 && totalDebt >= limit) || limit <= 0) {
        status = 'bloqueado';
      } else if (utilizationPct >= 80) {
        status = 'alerta';
      }

      map.set(c.id, {
        totalDebt,
        overdueAmount,
        overdueCount,
        availableCredit,
        utilizationPct,
        status,
        isNearLimit,
      });
    }
    return map;
  }, [state.clients, state.sales]);

  const getClientMetrics = (clientId: string): ClientCreditMetrics => {
    return (
      metricsMap.get(clientId) || {
        totalDebt: 0,
        overdueAmount: 0,
        overdueCount: 0,
        availableCredit: 0,
        utilizationPct: 0,
        status: 'habilitado',
        isNearLimit: false,
      }
    );
  };

  const alerts: LiveAlerts = useMemo(() => {
    const today = todayISO();

    const brokenPromises = state.events.filter(
      (e) =>
        e.type === 'promesa_pago' &&
        e.status !== 'cumplida' &&
        Boolean(e.promisedDate && e.promisedDate < today)
    );

    const pendingBankPayments = state.events.filter(
      (e) => e.type === 'pago_banco' && e.bankStatus === 'pendiente_banco'
    );

    const todayTasks = state.events.filter((e) => {
      if (e.status === 'cumplida') return false;
      if (e.type === 'aviso_llamar' && e.remindDate && e.remindDate <= today) return true;
      if (e.type === 'promesa_pago' && e.promisedDate === today) return true;
      return false;
    });

    const nearLimitClients = state.clients
      .map((client) => ({ client, metrics: getClientMetrics(client.id) }))
      .filter(({ metrics }) => metrics.isNearLimit);

    const totalCount =
      brokenPromises.length +
      pendingBankPayments.length +
      todayTasks.length +
      nearLimitClients.length;

    return {
      brokenPromises,
      pendingBankPayments,
      todayTasks,
      nearLimitClients,
      totalCount,
      hasCritical: brokenPromises.length > 0 || pendingBankPayments.length > 0,
    };
  }, [state.events, state.clients, metricsMap]);

  // Tono suave al iniciar (o al primer clic si el navegador bloquea autoplay)
  useEffect(() => {
    if (startupPlayedRef.current || !state.settings.soundEnabled || alerts.totalCount === 0) return;
    const playOnce = () => {
      if (startupPlayedRef.current) return;
      startupPlayedRef.current = true;
      if (alerts.hasCritical) playAlertTone();
      else playSoftChime();
      window.removeEventListener('pointerdown', playOnce);
    };
    // Intento directo + fallback al primer gesto del usuario
    try {
      playSoftChime();
    } catch {
      // autoplay bloqueado hasta interacción
    }
    window.addEventListener('pointerdown', playOnce, { once: true });
    return () => window.removeEventListener('pointerdown', playOnce);
  }, [alerts.totalCount, alerts.hasCritical, state.settings.soundEnabled]);

  const addClient: StoreContextValue['addClient'] = (data) => {
    const client: Client = {
      ...data,
      id: uid('cli'),
      reconciliationStatus: 'pendiente',
      lastReconciledAt: null,
      reconciledBalance: null,
      reconciliationNotes: '',
      createdAt: todayISO(),
    };
    mutate((prev) => ({ ...prev, clients: [client, ...prev.clients] }));
    return client;
  };

  const updateClient: StoreContextValue['updateClient'] = (id, patch) => {
    mutate((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const addSale: StoreContextValue['addSale'] = ({
    clientId,
    description,
    total,
    issueDate,
    dueDate,
  }) => {
    const client = state.clients.find((c) => c.id === clientId);
    const issue = issueDate || todayISO();
    const due = dueDate || addDaysISO(client?.paymentTermsDays ?? 30, issue);
    const num = `FC-${String(state.sales.length + 116).padStart(5, '0')}`;
    const sale: Sale = {
      id: uid('sal'),
      number: num,
      clientId,
      issueDate: issue,
      dueDate: due,
      description: description.trim() || 'Venta de mercadería',
      total: Math.max(0, Number(total)),
      paidAmount: 0,
      reconciled: 'pendiente',
      reconcileNote: '',
    };
    mutate((prev) => ({ ...prev, sales: [sale, ...prev.sales] }));
    return sale;
  };

  const applyPaymentToSales = (sales: Sale[], clientId: string, amount: number, saleId?: string) => {
    let remaining = amount;
    const next = sales.map((s) => ({ ...s }));

    if (saleId) {
      const target = next.find((s) => s.id === saleId && s.clientId === clientId);
      if (target) {
        const owed = Math.max(0, target.total - target.paidAmount);
        const applied = Math.min(owed, remaining);
        target.paidAmount += applied;
        remaining -= applied;
      }
    }

    if (remaining > 0) {
      const open = next
        .filter((s) => s.clientId === clientId && s.total > s.paidAmount)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
      for (const s of open) {
        if (remaining <= 0) break;
        const owed = Math.max(0, s.total - s.paidAmount);
        const applied = Math.min(owed, remaining);
        s.paidAmount += applied;
        remaining -= applied;
      }
    }
    return next;
  };

  const recordPayment: StoreContextValue['recordPayment'] = ({
    clientId,
    saleId,
    amount,
    method,
    reference,
    date,
    notes,
  }) => {
    const payment: Payment = {
      id: uid('pay'),
      clientId,
      saleId,
      date: date || todayISO(),
      amount: Math.max(0, Number(amount)),
      method,
      reference: reference.trim(),
      notes: (notes || '').trim(),
      reconciled: 'pendiente',
      reconcileNote: '',
    };
    mutate((prev) => ({
      ...prev,
      payments: [payment, ...prev.payments],
      sales: applyPaymentToSales(prev.sales, clientId, payment.amount, saleId),
    }));
    if (state.settings.soundEnabled) playConfirmTone();
    return payment;
  };

  const addEvent: StoreContextValue['addEvent'] = (data) => {
    const ev: ClientEvent = {
      ...data,
      id: uid('ev'),
      createdAt: todayISO(),
    };
    mutate((prev) => ({ ...prev, events: [ev, ...prev.events] }));
    if (state.settings.soundEnabled) playConfirmTone();
    return ev;
  };

  const updateEvent: StoreContextValue['updateEvent'] = (id, patch) => {
    mutate((prev) => ({
      ...prev,
      events: prev.events.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  };

  const completeEvent: StoreContextValue['completeEvent'] = (id) => {
    mutate((prev) => ({
      ...prev,
      events: prev.events.map((e) => (e.id === id ? { ...e, status: 'cumplida' } : e)),
    }));
    if (state.settings.soundEnabled) playConfirmTone();
  };

  const postponeEvent: StoreContextValue['postponeEvent'] = (id, daysOrDate) => {
    mutate((prev) => ({
      ...prev,
      events: prev.events.map((e) => {
        if (e.id !== id) return e;
        const nextDate =
          typeof daysOrDate === 'number' ? addDaysISO(daysOrDate, todayISO()) : daysOrDate;
        if (e.type === 'promesa_pago') {
          return { ...e, promisedDate: nextDate, status: 'pendiente' };
        }
        return { ...e, remindDate: nextDate, status: 'pendiente' };
      }),
    }));
    if (state.settings.soundEnabled) playConfirmTone();
  };

  const resolveBankPayment: StoreContextValue['resolveBankPayment'] = (
    eventId,
    resolution,
    confirmedAmount,
    note
  ) => {
    const ev = state.events.find((e) => e.id === eventId);
    if (!ev) return;

    const finalAmount =
      confirmedAmount !== undefined ? confirmedAmount : Number(ev.reportedAmount || 0);

    mutate((prev) => {
      const nextEvents = prev.events.map((e) =>
        e.id === eventId
          ? {
              ...e,
              bankStatus: resolution,
              confirmedAmount: resolution === 'confirmado' ? finalAmount : e.confirmedAmount,
              notes: note ? `${e.notes ? e.notes + ' · ' : ''}${note}` : e.notes,
            }
          : e
      );

      if (resolution === 'confirmado' && finalAmount > 0) {
        const payment: Payment = {
          id: uid('pay'),
          clientId: ev.clientId,
          date: ev.estimatedDate || todayISO(),
          amount: finalAmount,
          method: ev.paymentMethod || 'Transferencia',
          reference: 'Verificado en banco',
          notes: note || ev.summary,
          reconciled: 'conciliado',
          reconcileNote: 'Confirmado desde verificación bancaria',
        };
        return {
          ...prev,
          events: nextEvents,
          payments: [payment, ...prev.payments],
          sales: applyPaymentToSales(prev.sales, ev.clientId, finalAmount),
        };
      }
      return { ...prev, events: nextEvents };
    });

    if (state.settings.soundEnabled) playConfirmTone();
  };

  const reconcileSale: StoreContextValue['reconcileSale'] = (saleId, status, note) => {
    mutate((prev) => ({
      ...prev,
      sales: prev.sales.map((s) =>
        s.id === saleId
          ? { ...s, reconciled: status, reconcileNote: note !== undefined ? note : s.reconcileNote }
          : s
      ),
    }));
  };

  const reconcilePayment: StoreContextValue['reconcilePayment'] = (paymentId, status, note) => {
    mutate((prev) => ({
      ...prev,
      payments: prev.payments.map((p) =>
        p.id === paymentId
          ? { ...p, reconciled: status, reconcileNote: note !== undefined ? note : p.reconcileNote }
          : p
      ),
    }));
  };

  const markClientReconciled: StoreContextValue['markClientReconciled'] = (
    clientId,
    status,
    reconciledBalance,
    notes
  ) => {
    const today = todayISO();
    const ev: ClientEvent = {
      id: uid('ev'),
      clientId,
      type: 'conciliacion',
      createdAt: today,
      summary:
        status === 'conciliado'
          ? `Cuenta conciliada ($${Math.round(reconciledBalance).toLocaleString('es-AR')})`
          : `Conciliación marcada con diferencia`,
      notes,
    };
    mutate((prev) => ({
      ...prev,
      clients: prev.clients.map((c) =>
        c.id === clientId
          ? {
              ...c,
              reconciliationStatus: status,
              lastReconciledAt: today,
              reconciledBalance,
              reconciliationNotes: notes,
            }
          : c
      ),
      events: [ev, ...prev.events],
    }));
    if (state.settings.soundEnabled) playConfirmTone();
  };

  const addEmployee: StoreContextValue['addEmployee'] = (data) => {
    const emp: Employee = { ...data, id: uid('emp'), active: true };
    mutate((prev) => ({ ...prev, employees: [emp, ...prev.employees] }));
  };

  const updateEmployee: StoreContextValue['updateEmployee'] = (id, patch) => {
    mutate((prev) => ({
      ...prev,
      employees: prev.employees.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  };

  const addStaffMovement: StoreContextValue['addStaffMovement'] = (data) => {
    const closed = state.payrollCloses.find((c) => c.period === data.period);
    if (closed) {
      return { ok: false, error: `El período ${data.period} ya está cerrado.` };
    }
    const mov: EmployeeMovement = { ...data, id: uid('sm') };
    mutate((prev) => ({ ...prev, staffMovements: [mov, ...prev.staffMovements] }));
    if (state.settings.soundEnabled) playConfirmTone();
    return { ok: true };
  };

  const deleteStaffMovement: StoreContextValue['deleteStaffMovement'] = (id) => {
    const target = state.staffMovements.find((m) => m.id === id);
    if (!target) return;
    if (state.payrollCloses.some((c) => c.period === target.period)) return;
    mutate((prev) => ({
      ...prev,
      staffMovements: prev.staffMovements.filter((m) => m.id !== id),
    }));
  };

  const computePayroll: StoreContextValue['computePayroll'] = (period) => {
    const closedRecord = state.payrollCloses.find((c) => c.period === period);
    if (closedRecord) {
      return {
        isClosed: true,
        closedRecord,
        lines: closedRecord.lines,
        totals: closedRecord.totals,
      };
    }

    const activeEmps = state.employees.filter((e) => e.active);
    const movs = state.staffMovements.filter((m) => m.period === period);

    const lines: PayrollLine[] = activeEmps.map((emp) => {
      const empMovs = movs.filter((m) => m.employeeId === emp.id);
      let bonusesInClose = 0;
      let bonusesApart = 0;
      let purchasesToDeduct = 0;
      let purchasesApart = 0;
      let paymentsApplied = 0;

      for (const m of empMovs) {
        if (m.type === 'bono') {
          if (m.settlementMode === 'aparte') bonusesApart += m.amount;
          else bonusesInClose += m.amount;
        } else if (m.type === 'compra') {
          if (m.settlementMode === 'aparte') purchasesApart += m.amount;
          else purchasesToDeduct += m.amount;
        } else if (m.type === 'pago') {
          paymentsApplied += m.amount;
        }
      }

      const remainingPurchaseDebt = Math.max(0, purchasesToDeduct - paymentsApplied);
      const netToPay = emp.baseSalary + bonusesInClose - remainingPurchaseDebt;

      return {
        employeeId: emp.id,
        name: emp.name,
        position: emp.position,
        baseSalary: emp.baseSalary,
        bonusesInClose,
        bonusesApart,
        purchasesToDeduct,
        purchasesApart,
        paymentsApplied,
        remainingPurchaseDebt,
        netToPay,
      };
    });

    const totals = lines.reduce(
      (acc, l) => ({
        baseSalary: acc.baseSalary + l.baseSalary,
        bonusesInClose: acc.bonusesInClose + l.bonusesInClose,
        purchasesToDeduct: acc.purchasesToDeduct + l.purchasesToDeduct,
        paymentsApplied: acc.paymentsApplied + l.paymentsApplied,
        remainingPurchaseDebt: acc.remainingPurchaseDebt + l.remainingPurchaseDebt,
        netToPay: acc.netToPay + l.netToPay,
      }),
      {
        baseSalary: 0,
        bonusesInClose: 0,
        purchasesToDeduct: 0,
        paymentsApplied: 0,
        remainingPurchaseDebt: 0,
        netToPay: 0,
      }
    );

    return { isClosed: false, lines, totals };
  };

  const closePayrollPeriod: StoreContextValue['closePayrollPeriod'] = (period, notes) => {
    if (state.payrollCloses.some((c) => c.period === period)) return;
    const { lines, totals } = computePayroll(period);
    const closeRec: PayrollClose = {
      id: uid('pc'),
      period,
      closedAt: todayISO(),
      notes: notes.trim(),
      totals,
      lines,
    };
    mutate((prev) => ({ ...prev, payrollCloses: [closeRec, ...prev.payrollCloses] }));
    if (state.settings.soundEnabled) playConfirmTone();
  };

  const updateSettings: StoreContextValue['updateSettings'] = (patch) => {
    mutate((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  };

  const importBackup: StoreContextValue['importBackup'] = (jsonText) => {
    try {
      const parsed = JSON.parse(jsonText) as AppState;
      if (!Array.isArray(parsed.clients) || !Array.isArray(parsed.sales)) {
        return { ok: false, error: 'El archivo no tiene el formato de respaldo de Telsoft Agenda.' };
      }
      setState({
        ...createSeedState(),
        ...parsed,
        lastSavedAt: new Date().toISOString(),
      });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Archivo JSON inválido.' };
    }
  };

  const resetToSeed = () => {
    setState(createSeedState());
  };

  const triggerTestSoundAndLight = () => {
    setTestFlashActive(true);
    playAlertTone();
    if (state.settings.notificationsEnabled) {
      sendBrowserNotification(
        'Telsoft Agenda — Prueba de alerta',
        `Tienes ${alerts.totalCount} alerta(s) activa(s) en tu agenda de cobranzas.`
      );
    }
    window.setTimeout(() => setTestFlashActive(false), 2600);
  };

  return (
    <StoreContext.Provider
      value={{
        state,
        alerts,
        testFlashActive,
        getClientMetrics,
        getClientById,
        addClient,
        updateClient,
        addSale,
        recordPayment,
        addEvent,
        updateEvent,
        completeEvent,
        postponeEvent,
        resolveBankPayment,
        reconcileSale,
        reconcilePayment,
        markClientReconciled,
        addEmployee,
        updateEmployee,
        addStaffMovement,
        deleteStaffMovement,
        computePayroll,
        closePayrollPeriod,
        updateSettings,
        importBackup,
        resetToSeed,
        triggerTestSoundAndLight,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore debe usarse dentro de StoreProvider');
  return ctx;
}

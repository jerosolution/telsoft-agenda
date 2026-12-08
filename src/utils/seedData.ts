import type { AppState } from '../types/models';

export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addDaysISO(days: number, baseDate?: string): string {
  const base = baseDate ? new Date(`${baseDate}T12:00:00`) : new Date();
  base.setDate(base.getDate() + days);
  return `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}-${String(base.getDate()).padStart(2, '0')}`;
}

export function currentPeriodISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMoney(value: number | null | undefined): string {
  const n = Number(value || 0);
  return '$' + Math.round(n).toLocaleString('es-AR');
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const clean = iso.includes('T') ? iso : `${iso}T12:00:00`;
  const d = new Date(clean);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function createSeedState(): AppState {
  const today = todayISO();
  const period = currentPeriodISO();

  return {
    clients: [
      {
        id: 'cli-agro',
        name: 'Agroservicios Pampeanos S.R.L.',
        taxId: '30-70933412-1',
        contactName: 'Fernando Ruiz',
        phone: '+54 2954 43-8821',
        email: 'administracion@agropampeanos.com',
        city: 'Santa Rosa',
        category: 'Agro / Distribuidor',
        creditLimit: 1500000,
        paymentTermsDays: 30,
        reconciliationStatus: 'pendiente',
        lastReconciledAt: addDaysISO(-18),
        reconciledBalance: 980000,
        reconciliationNotes: 'Falta verificar transferencia informada por $320.000 en extracto.',
        createdAt: addDaysISO(-60),
      },
      {
        id: 'cli-nortena',
        name: 'Constructora Norteña S.A.',
        taxId: '30-71120588-3',
        contactName: 'Ricardo Paz',
        phone: '+54 381 422-7740',
        email: 'tesoreria@nortena.com',
        city: 'Tucumán',
        category: 'Construcción',
        creditLimit: 1200000,
        paymentTermsDays: 30,
        reconciliationStatus: 'con_diferencia',
        lastReconciledAt: addDaysISO(-25),
        reconciledBalance: 1090000,
        reconciliationNotes: 'Diferencia de $45.000 en nota de crédito pendiente de imputar.',
        createdAt: addDaysISO(-90),
      },
      {
        id: 'cli-pradera',
        name: 'Supermercados La Pradera',
        taxId: '30-68441209-7',
        contactName: 'Valeria Castro',
        phone: '+54 261 429-1180',
        email: 'proveedores@lapradera.com',
        city: 'Mendoza',
        category: 'Supermercado',
        creditLimit: 1000000,
        paymentTermsDays: 15,
        reconciliationStatus: 'conciliado',
        lastReconciledAt: addDaysISO(-4),
        reconciledBalance: 940000,
        reconciliationNotes: 'Saldos validados contra resumen mensual.',
        createdAt: addDaysISO(-120),
      },
      {
        id: 'cli-roble',
        name: 'Distribuidora El Roble S.A.',
        taxId: '30-71458290-4',
        contactName: 'Carlos Méndez',
        phone: '+54 11 4821-9034',
        email: 'compras@elroble.com',
        city: 'Córdoba',
        category: 'Mayorista',
        creditLimit: 2200000,
        paymentTermsDays: 30,
        reconciliationStatus: 'conciliado',
        lastReconciledAt: addDaysISO(-2),
        reconciledBalance: 650000,
        reconciliationNotes: 'Cuenta al día y conciliada.',
        createdAt: addDaysISO(-150),
      },
      {
        id: 'cli-ferresur',
        name: 'Ferretería Industrial Sur',
        taxId: '30-69882114-9',
        contactName: 'Patricia Gómez',
        phone: '+54 341 519-4410',
        email: 'pagos@ferresur.com',
        city: 'Rosario',
        category: 'Minorista',
        creditLimit: 900000,
        paymentTermsDays: 30,
        reconciliationStatus: 'pendiente',
        lastReconciledAt: addDaysISO(-10),
        reconciledBalance: 420000,
        reconciliationNotes: 'Revisar cheque diferido depositado el lunes.',
        createdAt: addDaysISO(-80),
      },
    ],
    sales: [
      {
        id: 'sal-1',
        number: 'FC-00104',
        clientId: 'cli-agro',
        issueDate: addDaysISO(-28),
        dueDate: addDaysISO(2),
        description: 'Insumos campaña + repuestos línea agro',
        total: 840000,
        paidAmount: 0,
        reconciled: 'conciliado',
        reconcileNote: 'Coincide con remito firmado',
      },
      {
        id: 'sal-2',
        number: 'FC-00112',
        clientId: 'cli-agro',
        issueDate: addDaysISO(-12),
        dueDate: addDaysISO(18),
        description: 'Reposición lubricantes y filtros',
        total: 540000,
        paidAmount: 0,
        reconciled: 'pendiente',
        reconcileNote: '',
      },
      {
        id: 'sal-3',
        number: 'FC-00091',
        clientId: 'cli-nortena',
        issueDate: addDaysISO(-44),
        dueDate: addDaysISO(-14),
        description: 'Materiales obra etapa 2',
        total: 1135000,
        paidAmount: 200000,
        reconciled: 'con_diferencia',
        reconcileNote: 'Cliente reclama nota de crédito de $45.000',
      },
      {
        id: 'sal-4',
        number: 'FC-00108',
        clientId: 'cli-pradera',
        issueDate: addDaysISO(-11),
        dueDate: addDaysISO(4),
        description: 'Reposición mercadería 3 sucursales',
        total: 940000,
        paidAmount: 0,
        reconciled: 'conciliado',
        reconcileNote: 'Validado por administración',
      },
      {
        id: 'sal-5',
        number: 'FC-00115',
        clientId: 'cli-roble',
        issueDate: addDaysISO(-9),
        dueDate: addDaysISO(21),
        description: 'Pedido mayorista línea A',
        total: 650000,
        paidAmount: 0,
        reconciled: 'conciliado',
        reconcileNote: 'Sin observaciones',
      },
      {
        id: 'sal-6',
        number: 'FC-00110',
        clientId: 'cli-ferresur',
        issueDate: addDaysISO(-20),
        dueDate: addDaysISO(10),
        description: 'Herramientas eléctricas surtidas',
        total: 420000,
        paidAmount: 0,
        reconciled: 'pendiente',
        reconcileNote: '',
      },
    ],
    payments: [
      {
        id: 'pay-1',
        clientId: 'cli-nortena',
        saleId: 'sal-3',
        date: addDaysISO(-18),
        amount: 200000,
        method: 'Transferencia',
        reference: 'TRF-88341',
        notes: 'Pago parcial a cuenta de FC-00091',
        reconciled: 'conciliado',
        reconcileNote: 'Acreditado en Banco Nación',
      },
      {
        id: 'pay-2',
        clientId: 'cli-roble',
        date: addDaysISO(-25),
        amount: 480000,
        method: 'Transferencia',
        reference: 'TRF-87910',
        notes: 'Cancelación saldo mes anterior',
        reconciled: 'conciliado',
        reconcileNote: 'Verificado en extracto',
      },
    ],
    events: [
      {
        id: 'ev-1',
        clientId: 'cli-agro',
        type: 'pago_banco',
        createdAt: addDaysISO(-1),
        summary: 'Cliente informa transferencia de $320.000 sin ticket enviado',
        notes: 'Fernando avisó por WhatsApp que transfirió ayer a la tarde desde Banco Galicia.',
        reportedAmount: 320000,
        estimatedDate: addDaysISO(-1),
        paymentMethod: 'Transferencia',
        askReceipt: true,
        bankStatus: 'pendiente_banco',
      },
      {
        id: 'ev-2',
        clientId: 'cli-nortena',
        type: 'promesa_pago',
        createdAt: addDaysISO(-6),
        summary: 'Promesa de pago parcial por saldo vencido FC-00091',
        notes: 'Ricardo Paz se comprometió a transferir el saldo vencido.',
        promisedAmount: 450000,
        promisedDate: addDaysISO(-2), // Vencida -> Incumplida!
        status: 'pendiente',
      },
      {
        id: 'ev-3',
        clientId: 'cli-pradera',
        type: 'aviso_llamar',
        createdAt: addDaysISO(-3),
        summary: 'Llamar a Valeria por límite al 94% antes del nuevo pedido',
        notes: 'Confirmar fecha de cancelación de FC-00108 para liberar cupo.',
        remindDate: today, // Para HOY!
        status: 'pendiente',
      },
      {
        id: 'ev-4',
        clientId: 'cli-agro',
        type: 'aviso_llamar',
        createdAt: addDaysISO(-2),
        summary: 'Confirmar recepción de comprobante y próximo vencimiento',
        notes: 'Si no entra hoy en banco, volver a pedir ticket.',
        remindDate: addDaysISO(7),
        status: 'pendiente',
      },
      {
        id: 'ev-5',
        clientId: 'cli-ferresur',
        type: 'gestion_cobro',
        createdAt: addDaysISO(-4),
        summary: 'Consulta telefónica sobre factura FC-00110',
        notes: 'Se reenvió PDF por correo a Patricia Gómez.',
      },
    ],
    employees: [
      {
        id: 'emp-1',
        name: 'Diego Morales',
        position: 'Ventas / Reparto',
        baseSalary: 950000,
        discountLimit: 250000,
        active: true,
      },
      {
        id: 'emp-2',
        name: 'Lucía Fernández',
        position: 'Administración y Cobranzas',
        baseSalary: 1050000,
        discountLimit: 250000,
        active: true,
      },
      {
        id: 'emp-3',
        name: 'Matías Rojas',
        position: 'Depósito y Logística',
        baseSalary: 820000,
        discountLimit: 200000,
        active: true,
      },
    ],
    staffMovements: [
      {
        id: 'sm-1',
        employeeId: 'emp-1',
        period,
        type: 'compra',
        date: addDaysISO(-5),
        amount: 85000,
        description: 'Retiro de mercadería (caja herramientas + insumos)',
        reference: 'REM-412',
        settlementMode: 'cierre_sueldo',
      },
      {
        id: 'sm-2',
        employeeId: 'emp-1',
        period,
        type: 'bono',
        date: addDaysISO(-2),
        amount: 120000,
        description: 'Bono cumplimiento objetivo mensual de cobranzas',
        reference: 'BONO-01',
        settlementMode: 'cierre_sueldo',
      },
      {
        id: 'sm-3',
        employeeId: 'emp-3',
        period,
        type: 'compra',
        date: addDaysISO(-7),
        amount: 110000,
        description: 'Compra de mercadería consumo personal',
        reference: 'REM-405',
        settlementMode: 'cierre_sueldo',
      },
      {
        id: 'sm-4',
        employeeId: 'emp-3',
        period,
        type: 'pago',
        date: addDaysISO(-3),
        amount: 40000,
        description: 'Cancelación parcial en efectivo antes del cierre',
        reference: 'REC-088',
        settlementMode: 'cierre_sueldo',
        paymentMethod: 'Efectivo',
      },
    ],
    payrollCloses: [],
    settings: {
      companyName: 'Telsoft Distribuidora',
      soundEnabled: true,
      notificationsEnabled: false,
      showSummaryOnStart: true,
    },
    lastSavedAt: new Date().toISOString(),
  };
}

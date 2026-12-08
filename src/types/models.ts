export type ReconciliationState = 'conciliado' | 'pendiente' | 'con_diferencia';

export interface Client {
  id: string;
  name: string;
  taxId: string;
  contactName: string;
  phone: string;
  email: string;
  city: string;
  category: string;
  creditLimit: number;
  paymentTermsDays: number;
  reconciliationStatus: ReconciliationState;
  lastReconciledAt: string | null;
  reconciledBalance: number | null;
  reconciliationNotes: string;
  createdAt: string;
}

export interface Sale {
  id: string;
  number: string;
  clientId: string;
  issueDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  description: string;
  total: number;
  paidAmount: number;
  reconciled: ReconciliationState;
  reconcileNote: string;
}

export type PaymentMethod = 'Transferencia' | 'Depósito' | 'Cheque' | 'Efectivo' | 'Otro';

export interface Payment {
  id: string;
  clientId: string;
  saleId?: string;
  date: string; // YYYY-MM-DD
  amount: number;
  method: PaymentMethod;
  reference: string;
  notes: string;
  reconciled: ReconciliationState;
  reconcileNote: string;
}

export type EventType =
  | 'gestion_cobro'
  | 'promesa_pago'
  | 'aviso_llamar'
  | 'pago_banco'
  | 'conciliacion';

export type BankVerifyStatus =
  | 'pendiente_banco'
  | 'confirmado'
  | 'con_diferencia'
  | 'no_encontrado';

export interface ClientEvent {
  id: string;
  clientId: string;
  type: EventType;
  createdAt: string;
  summary: string;
  notes: string;
  // Promesa de pago
  promisedAmount?: number;
  promisedDate?: string; // YYYY-MM-DD
  // Avisar / Volver a llamar
  remindDate?: string; // YYYY-MM-DD
  // Estado general para promesas y avisos
  status?: 'pendiente' | 'cumplida' | 'incumplida';
  // Pago informado · Verificar en banco
  reportedAmount?: number;
  estimatedDate?: string; // YYYY-MM-DD
  paymentMethod?: PaymentMethod;
  askReceipt?: boolean;
  bankStatus?: BankVerifyStatus;
  confirmedAmount?: number;
}

export interface Employee {
  id: string;
  name: string;
  position: string;
  baseSalary: number;
  discountLimit: number;
  active: boolean;
}

export type StaffMovementType = 'compra' | 'bono' | 'pago';

export interface EmployeeMovement {
  id: string;
  employeeId: string;
  period: string; // YYYY-MM
  type: StaffMovementType;
  date: string; // YYYY-MM-DD
  amount: number;
  description: string;
  reference: string;
  settlementMode: 'cierre_sueldo' | 'aparte';
  paymentMethod?: 'Efectivo' | 'Transferencia';
}

export interface PayrollLine {
  employeeId: string;
  name: string;
  position: string;
  baseSalary: number;
  bonusesInClose: number;
  bonusesApart: number;
  purchasesToDeduct: number;
  purchasesApart: number;
  paymentsApplied: number;
  remainingPurchaseDebt: number;
  netToPay: number;
}

export interface PayrollClose {
  id: string;
  period: string; // YYYY-MM
  closedAt: string;
  notes: string;
  totals: {
    baseSalary: number;
    bonusesInClose: number;
    purchasesToDeduct: number;
    paymentsApplied: number;
    remainingPurchaseDebt: number;
    netToPay: number;
  };
  lines: PayrollLine[];
}

export interface AppSettings {
  companyName: string;
  soundEnabled: boolean;
  notificationsEnabled: boolean;
  showSummaryOnStart: boolean;
}

export interface AppState {
  clients: Client[];
  sales: Sale[];
  payments: Payment[];
  events: ClientEvent[];
  employees: Employee[];
  staffMovements: EmployeeMovement[];
  payrollCloses: PayrollClose[];
  settings: AppSettings;
  lastSavedAt: string;
}

export interface ClientCreditMetrics {
  totalDebt: number;
  overdueAmount: number;
  overdueCount: number;
  availableCredit: number;
  utilizationPct: number;
  status: 'habilitado' | 'alerta' | 'bloqueado';
  isNearLimit: boolean; // >= 90%
}

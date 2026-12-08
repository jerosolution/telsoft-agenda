import type { AppState, Client, ClientCreditMetrics } from '../types/models';
import { todayISO } from './seedData';

export function exportJsonBackup(state: AppState) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `telsoft-agenda-respaldo-${todayISO()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportClientsCsv(
  clients: Client[],
  getMetrics: (clientId: string) => ClientCreditMetrics
) {
  const headers = [
    'Razón Social',
    'CUIT/ID',
    'Contacto',
    'Teléfono',
    'Ciudad',
    'Límite de Crédito',
    'Deuda Actual',
    'Crédito Disponible',
    'Uso %',
    'Vencido',
    'Plazo (días)',
    'Estado Crédito',
    'Conciliación',
    'Última Conciliación',
  ];

  const escapeCsv = (val: unknown) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const rows = clients.map((c) => {
    const m = getMetrics(c.id);
    return [
      c.name,
      c.taxId,
      c.contactName,
      c.phone,
      c.city,
      m.totalDebt >= 0 ? c.creditLimit : 0,
      m.totalDebt,
      m.availableCredit,
      `${m.utilizationPct}%`,
      m.overdueAmount,
      c.paymentTermsDays,
      m.status,
      c.reconciliationStatus,
      c.lastReconciledAt || '',
    ]
      .map(escapeCsv)
      .join(',');
  });

  // BOM UTF-8 para que Excel abra acentos y eñes correctamente
  const csv = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `telsoft-agenda-cartera-${todayISO()}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

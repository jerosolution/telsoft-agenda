import { useState } from 'react';
import { Check, Clock, CalendarPlus, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatDate, formatMoney, todayISO } from '../utils/seedData';

export function FinancePage({
  globalSearch,
  onOpenClient,
}: {
  globalSearch: string;
  onOpenClient: (clientId: string) => void;
}) {
  const { state, getClientById, getClientMetrics, completeEvent, postponeEvent } = useStore();
  const [tab, setTab] = useState<'vencimientos' | 'agenda' | 'limites'>('vencimientos');
  const today = todayISO();
  const q = globalSearch.trim().toLowerCase();

  const openSales = state.sales
    .filter((s) => s.total > s.paidAmount)
    .filter((s) => {
      if (!q) return true;
      const cli = getClientById(s.clientId);
      return (
        String(cli?.name || '').toLowerCase().includes(q) ||
        s.number.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const agendaEvents = state.events
    .filter((e) => (e.type === 'promesa_pago' || e.type === 'aviso_llamar') && e.status !== 'cumplida')
    .filter((e) => {
      if (!q) return true;
      const cli = getClientById(e.clientId);
      return (
        String(cli?.name || '').toLowerCase().includes(q) ||
        e.summary.toLowerCase().includes(q)
      );
    })
    .sort((a, b) =>
      String(a.promisedDate || a.remindDate || '').localeCompare(
        String(b.promisedDate || b.remindDate || '')
      )
    );

  const clients = state.clients.filter(
    (c) => !q || c.name.toLowerCase().includes(q) || c.contactName.toLowerCase().includes(q)
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Finanzas y límites</h1>
          <p className="page-subtitle">
            Seguimiento de vencimientos, promesas de pago, avisos programados y límites de crédito.
          </p>
        </div>
      </div>

      <div className="toolbar">
        <div className="filter-pills">
          <button
            type="button"
            className={`filter-pill ${tab === 'vencimientos' ? 'active' : ''}`}
            onClick={() => setTab('vencimientos')}
          >
            Vencimientos ({openSales.length})
          </button>
          <button
            type="button"
            className={`filter-pill ${tab === 'agenda' ? 'active' : ''}`}
            onClick={() => setTab('agenda')}
          >
            Promesas y avisos ({agendaEvents.length})
          </button>
          <button
            type="button"
            className={`filter-pill ${tab === 'limites' ? 'active' : ''}`}
            onClick={() => setTab('limites')}
          >
            Límites de crédito ({clients.length})
          </button>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          {tab === 'vencimientos' && (
            openSales.length === 0 ? (
              <div className="empty-state">No hay comprobantes pendientes de cobro.</div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Comprobante</th>
                    <th>Cliente</th>
                    <th>Vencimiento</th>
                    <th>Estado</th>
                    <th className="text-right">Saldo pendiente</th>
                    <th className="text-right">Ficha</th>
                  </tr>
                </thead>
                <tbody>
                  {openSales.map((s) => {
                    const cli = getClientById(s.clientId);
                    const rem = Math.max(0, s.total - s.paidAmount);
                    const isOverdue = s.dueDate < today;
                    return (
                      <tr key={s.id} className={isOverdue ? 'row-alert-red' : ''}>
                        <td className="num" style={{ fontWeight: 700 }}>
                          {s.number}
                        </td>
                        <td style={{ fontWeight: 600 }}>{cli?.name}</td>
                        <td className="num">{formatDate(s.dueDate)}</td>
                        <td>
                          {isOverdue ? (
                            <span className="badge badge-red">Vencido</span>
                          ) : (
                            <span className="badge badge-green">Vigente</span>
                          )}
                        </td>
                        <td className="text-right num" style={{ fontWeight: 700 }}>
                          {formatMoney(rem)}
                        </td>
                        <td className="text-right">
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => onOpenClient(s.clientId)}
                          >
                            Gestionar <ArrowRight size={13} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )
          )}

          {tab === 'agenda' && (
            agendaEvents.length === 0 ? (
              <div className="empty-state">No hay promesas ni avisos pendientes.</div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th>Tipo</th>
                    <th>Detalle</th>
                    <th>Fecha</th>
                    <th className="text-right">Monto</th>
                    <th className="text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {agendaEvents.map((ev) => {
                    const cli = getClientById(ev.clientId);
                    const targetDate = ev.promisedDate || ev.remindDate || '';
                    const isBroken = ev.type === 'promesa_pago' && targetDate < today;
                    return (
                      <tr key={ev.id} className={isBroken ? 'row-alert-red' : ''}>
                        <td style={{ fontWeight: 600 }}>{cli?.name}</td>
                        <td>
                          {isBroken ? (
                            <span className="badge badge-red">Incumplida</span>
                          ) : ev.type === 'promesa_pago' ? (
                            <span className="badge badge-amber">Promesa de pago</span>
                          ) : (
                            <span className="badge badge-green">Aviso / Llamar</span>
                          )}
                        </td>
                        <td>{ev.summary}</td>
                        <td className="num">{formatDate(targetDate)}</td>
                        <td className="text-right num">
                          {ev.promisedAmount ? formatMoney(ev.promisedAmount) : '—'}
                        </td>
                        <td className="text-right">
                          <div style={{ display: 'inline-flex', gap: 5 }}>
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={() => completeEvent(ev.id)}
                            >
                              <Check size={12} /> Cumplido
                            </button>
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => postponeEvent(ev.id, 1)}
                            >
                              <Clock size={12} /> +1d
                            </button>
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => postponeEvent(ev.id, 7)}
                            >
                              <CalendarPlus size={12} /> +7d
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )
          )}

          {tab === 'limites' && (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th className="text-right">Plazo</th>
                  <th className="text-right">Límite</th>
                  <th className="text-right">Deuda actual</th>
                  <th className="text-right">Disponible</th>
                  <th>Uso</th>
                  <th className="text-right">Ficha</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((c) => {
                  const m = getClientMetrics(c.id);
                  const barColor =
                    m.status === 'bloqueado' ? 'red' : m.status === 'alerta' ? 'amber' : 'green';
                  return (
                    <tr key={c.id} className={m.isNearLimit ? 'row-alert-amber' : ''}>
                      <td style={{ fontWeight: 600 }}>{c.name}</td>
                      <td className="text-right num">{c.paymentTermsDays}d</td>
                      <td className="text-right num">{formatMoney(c.creditLimit)}</td>
                      <td className="text-right num" style={{ fontWeight: 700 }}>
                        {formatMoney(m.totalDebt)}
                      </td>
                      <td className="text-right num" style={{ color: 'var(--green)', fontWeight: 600 }}>
                        {formatMoney(m.availableCredit)}
                      </td>
                      <td style={{ width: 140 }}>
                        <div className="num" style={{ fontSize: 11.5 }}>{m.utilizationPct}%</div>
                        <div className="credit-bar">
                          <div
                            className={`credit-bar-fill ${barColor}`}
                            style={{ width: `${Math.min(100, m.utilizationPct)}%` }}
                          />
                        </div>
                      </td>
                      <td className="text-right">
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => onOpenClient(c.id)}
                        >
                          Ajustar
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

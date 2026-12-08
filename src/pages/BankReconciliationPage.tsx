import { useState } from 'react';
import { Check, Landmark, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatDate, formatMoney } from '../utils/seedData';
import type { ReconciliationState } from '../types/models';

export function BankReconciliationPage({
  globalSearch,
  onOpenClient,
}: {
  globalSearch: string;
  onOpenClient: (clientId: string) => void;
}) {
  const {
    state,
    alerts,
    getClientById,
    getClientMetrics,
    resolveBankPayment,
    reconcilePayment,
    reconcileSale,
  } = useStore();
  const [tab, setTab] = useState<'pendientes_banco' | 'pagos' | 'comprobantes' | 'cuentas'>(
    'pendientes_banco'
  );
  const q = globalSearch.trim().toLowerCase();

  const bankEvents = state.events.filter((e) => {
    if (e.type !== 'pago_banco') return false;
    if (!q) return true;
    const cli = getClientById(e.clientId);
    return (
      String(cli?.name || '').toLowerCase().includes(q) ||
      e.summary.toLowerCase().includes(q)
    );
  });

  const payments = state.payments.filter((p) => {
    if (!q) return true;
    const cli = getClientById(p.clientId);
    return (
      String(cli?.name || '').toLowerCase().includes(q) ||
      p.reference.toLowerCase().includes(q)
    );
  });

  const sales = state.sales.filter((s) => {
    if (!q) return true;
    const cli = getClientById(s.clientId);
    return (
      String(cli?.name || '').toLowerCase().includes(q) ||
      s.number.toLowerCase().includes(q)
    );
  });

  const clients = state.clients.filter((c) => !q || c.name.toLowerCase().includes(q));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Conciliación bancaria y de cuentas</h1>
          <p className="page-subtitle">
            Verificación de pagos informados sin comprobante, control contra extractos bancarios y
            saldos conciliados.
          </p>
        </div>
      </div>

      <div className="toolbar">
        <div className="filter-pills">
          <button
            type="button"
            className={`filter-pill ${tab === 'pendientes_banco' ? 'active' : ''}`}
            onClick={() => setTab('pendientes_banco')}
          >
            Verificar en banco ({alerts.pendingBankPayments.length} pend.)
          </button>
          <button
            type="button"
            className={`filter-pill ${tab === 'pagos' ? 'active' : ''}`}
            onClick={() => setTab('pagos')}
          >
            Pagos ({payments.length})
          </button>
          <button
            type="button"
            className={`filter-pill ${tab === 'comprobantes' ? 'active' : ''}`}
            onClick={() => setTab('comprobantes')}
          >
            Comprobantes ({sales.length})
          </button>
          <button
            type="button"
            className={`filter-pill ${tab === 'cuentas' ? 'active' : ''}`}
            onClick={() => setTab('cuentas')}
          >
            Saldos por cliente ({clients.length})
          </button>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          {tab === 'pendientes_banco' && (
            bankEvents.length === 0 ? (
              <div className="empty-state">No hay pagos informados para verificar en banco.</div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th>Detalle / Observaciones</th>
                    <th>Medio / Fecha est.</th>
                    <th>Estado</th>
                    <th className="text-right">Monto informado</th>
                    <th className="text-right">Resolución</th>
                  </tr>
                </thead>
                <tbody>
                  {bankEvents.map((ev) => {
                    const cli = getClientById(ev.clientId);
                    const isPending = ev.bankStatus === 'pendiente_banco';
                    return (
                      <tr key={ev.id} className={isPending ? 'row-alert-amber' : ''}>
                        <td>
                          <button
                            type="button"
                            onClick={() => onOpenClient(ev.clientId)}
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              font: 'inherit',
                              fontWeight: 700,
                              color: 'var(--ink)',
                              cursor: 'pointer',
                            }}
                          >
                            {cli?.name}
                          </button>
                        </td>
                        <td>
                          <div style={{ fontWeight: 500 }}>{ev.summary}</div>
                          {ev.notes && (
                            <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{ev.notes}</div>
                          )}
                        </td>
                        <td className="num">
                          <div>{ev.paymentMethod}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                            {formatDate(ev.estimatedDate)}
                          </div>
                        </td>
                        <td>
                          {ev.bankStatus === 'pendiente_banco' && (
                            <span className="badge badge-amber">
                              <Landmark size={11} /> Pendiente de banco
                            </span>
                          )}
                          {ev.bankStatus === 'confirmado' && (
                            <span className="badge badge-green">Encontrado y aplicado</span>
                          )}
                          {ev.bankStatus === 'con_diferencia' && (
                            <span className="badge badge-red">Con diferencia</span>
                          )}
                          {ev.bankStatus === 'no_encontrado' && (
                            <span className="badge badge-red">No encontrado</span>
                          )}
                        </td>
                        <td className="text-right num" style={{ fontWeight: 700 }}>
                          {formatMoney(ev.reportedAmount)}
                        </td>
                        <td className="text-right">
                          {isPending ? (
                            <div style={{ display: 'inline-flex', gap: 5, flexWrap: 'wrap' }}>
                              <button
                                className="btn btn-primary btn-sm"
                                onClick={() => resolveBankPayment(ev.id, 'confirmado')}
                              >
                                <Check size={12} /> Confirmar
                              </button>
                              <button
                                className="btn btn-amber btn-sm"
                                onClick={() =>
                                  resolveBankPayment(
                                    ev.id,
                                    'con_diferencia',
                                    undefined,
                                    'Diferencia detectada en extracto'
                                  )
                                }
                              >
                                Diferencia
                              </button>
                              <button
                                className="btn btn-danger btn-sm"
                                onClick={() =>
                                  resolveBankPayment(
                                    ev.id,
                                    'no_encontrado',
                                    undefined,
                                    'No encontrado · Pedir ticket'
                                  )
                                }
                              >
                                No encontrado
                              </button>
                            </div>
                          ) : (
                            <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>Resuelto</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )
          )}

          {tab === 'pagos' && (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Cliente</th>
                  <th>Medio / Referencia</th>
                  <th className="text-right">Monto</th>
                  <th>Estado</th>
                  <th>Observación</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="num">{formatDate(p.date)}</td>
                    <td style={{ fontWeight: 600 }}>{getClientById(p.clientId)?.name}</td>
                    <td>
                      {p.method} {p.reference ? `· ${p.reference}` : ''}
                    </td>
                    <td className="text-right num" style={{ fontWeight: 700, color: 'var(--green)' }}>
                      {formatMoney(p.amount)}
                    </td>
                    <td>
                      <select
                        className="select"
                        style={{ width: 145, padding: '4px 8px', fontSize: 12 }}
                        value={p.reconciled}
                        onChange={(e) =>
                          reconcilePayment(p.id, e.target.value as ReconciliationState)
                        }
                      >
                        <option value="pendiente">Pendiente</option>
                        <option value="conciliado">Conciliado</option>
                        <option value="con_diferencia">Con diferencia</option>
                      </select>
                    </td>
                    <td>
                      <input
                        className="input"
                        style={{ padding: '4px 8px', fontSize: 12 }}
                        placeholder="Nota contra extracto..."
                        value={p.reconcileNote}
                        onChange={(e) => reconcilePayment(p.id, p.reconciled, e.target.value)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'comprobantes' && (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Comp.</th>
                  <th>Cliente</th>
                  <th>Emisión</th>
                  <th className="text-right">Total</th>
                  <th>Estado</th>
                  <th>Observación</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((s) => (
                  <tr key={s.id}>
                    <td className="num" style={{ fontWeight: 700 }}>
                      {s.number}
                    </td>
                    <td style={{ fontWeight: 600 }}>{getClientById(s.clientId)?.name}</td>
                    <td className="num">{formatDate(s.issueDate)}</td>
                    <td className="text-right num">{formatMoney(s.total)}</td>
                    <td>
                      <select
                        className="select"
                        style={{ width: 145, padding: '4px 8px', fontSize: 12 }}
                        value={s.reconciled}
                        onChange={(e) =>
                          reconcileSale(s.id, e.target.value as ReconciliationState)
                        }
                      >
                        <option value="pendiente">Pendiente</option>
                        <option value="conciliado">Conciliado</option>
                        <option value="con_diferencia">Con diferencia</option>
                      </select>
                    </td>
                    <td>
                      <input
                        className="input"
                        style={{ padding: '4px 8px', fontSize: 12 }}
                        placeholder="Nota contra papeles..."
                        value={s.reconcileNote}
                        onChange={(e) => reconcileSale(s.id, s.reconciled, e.target.value)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'cuentas' && (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Estado</th>
                  <th>Última conciliación</th>
                  <th className="text-right">Saldo en sistema</th>
                  <th className="text-right">Saldo conciliado</th>
                  <th className="text-right">Diferencia</th>
                  <th className="text-right">Ficha</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((c) => {
                  const m = getClientMetrics(c.id);
                  const diff =
                    c.reconciledBalance !== null ? m.totalDebt - c.reconciledBalance : null;
                  return (
                    <tr key={c.id} className={c.reconciliationStatus === 'con_diferencia' ? 'row-alert-red' : ''}>
                      <td style={{ fontWeight: 600 }}>{c.name}</td>
                      <td>
                        {c.reconciliationStatus === 'conciliado' && (
                          <span className="badge badge-green">Conciliado</span>
                        )}
                        {c.reconciliationStatus === 'pendiente' && (
                          <span className="badge badge-neutral">Pendiente</span>
                        )}
                        {c.reconciliationStatus === 'con_diferencia' && (
                          <span className="badge badge-red">Con diferencia</span>
                        )}
                      </td>
                      <td className="num">{formatDate(c.lastReconciledAt)}</td>
                      <td className="text-right num">{formatMoney(m.totalDebt)}</td>
                      <td className="text-right num">
                        {c.reconciledBalance !== null ? formatMoney(c.reconciledBalance) : '—'}
                      </td>
                      <td
                        className="text-right num"
                        style={{
                          fontWeight: diff && diff !== 0 ? 700 : 400,
                          color: diff && diff !== 0 ? 'var(--red)' : 'var(--green)',
                        }}
                      >
                        {diff !== null ? formatMoney(diff) : '—'}
                      </td>
                      <td className="text-right">
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => onOpenClient(c.id)}
                        >
                          Conciliar <ArrowRight size={13} />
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

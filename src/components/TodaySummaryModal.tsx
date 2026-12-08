import { X, Check, Clock, CalendarPlus, Landmark, ArrowRight, AlertTriangle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatDate, formatMoney } from '../utils/seedData';

export function TodaySummaryModal({
  open,
  onClose,
  onOpenClient,
}: {
  open: boolean;
  onClose: () => void;
  onOpenClient: (clientId: string) => void;
}) {
  const { alerts, getClientById, completeEvent, postponeEvent, resolveBankPayment } = useStore();

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 className="modal-title">Resumen de Hoy — Agenda y Alertas Activas</h3>
            <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 2 }}>
              {alerts.totalCount > 0
                ? `Tienes ${alerts.totalCount} punto(s) prioritario(s) que requieren atención.`
                : 'Todo al día. No hay alertas críticas ni tareas vencidas.'}
            </div>
          </div>
          <button className="btn-icon" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {alerts.totalCount === 0 && (
            <div className="banner banner-green" style={{ marginBottom: 0 }}>
              <span>Excelente: no hay promesas incumplidas, pagos pendientes de banco ni clientes en alerta crítica.</span>
            </div>
          )}

          {/* 1. Promesas vencidas / incumplidas */}
          {alerts.brokenPromises.length > 0 && (
            <div className="card glow-red">
              <div className="card-header" style={{ background: 'var(--red-soft)' }}>
                <span className="card-title" style={{ color: 'var(--red)' }}>
                  Promesas de pago incumplidas ({alerts.brokenPromises.length})
                </span>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {alerts.brokenPromises.map((ev) => {
                  const cli = getClientById(ev.clientId);
                  return (
                    <div
                      key={ev.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                        flexWrap: 'wrap',
                        padding: '10px 12px',
                        border: '1px solid var(--red-border)',
                        borderRadius: 6,
                        background: '#fff',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700 }}>
                          {cli?.name || 'Cliente'}{' '}
                          <span className="badge badge-red">Incumplida</span>
                        </div>
                        <div style={{ fontSize: 13 }}>{ev.summary}</div>
                        <div className="num" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                          Prometido: <strong>{formatMoney(ev.promisedAmount)}</strong> · Fecha:{' '}
                          {formatDate(ev.promisedDate)}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => completeEvent(ev.id)}
                        >
                          <Check size={13} /> Marcar cumplido
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => postponeEvent(ev.id, 1)}
                        >
                          <Clock size={13} /> +1 día
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => postponeEvent(ev.id, 7)}
                        >
                          <CalendarPlus size={13} /> +7 días
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            onClose();
                            onOpenClient(ev.clientId);
                          }}
                        >
                          Ir a ficha <ArrowRight size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. Pagos informados pendientes de verificar en banco */}
          {alerts.pendingBankPayments.length > 0 && (
            <div className="card glow-amber">
              <div className="card-header" style={{ background: 'var(--amber-soft)' }}>
                <span className="card-title" style={{ color: 'var(--amber)' }}>
                  Pagos informados · Pendientes de verificar en banco ({alerts.pendingBankPayments.length})
                </span>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {alerts.pendingBankPayments.map((ev) => {
                  const cli = getClientById(ev.clientId);
                  return (
                    <div
                      key={ev.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                        flexWrap: 'wrap',
                        padding: '10px 12px',
                        border: '1px solid var(--amber-border)',
                        borderRadius: 6,
                        background: '#fff',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700 }}>
                          {cli?.name || 'Cliente'}{' '}
                          <span className="badge badge-amber">Pendiente de banco</span>
                        </div>
                        <div style={{ fontSize: 13 }}>{ev.summary}</div>
                        <div className="num" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                          Monto informado: <strong>{formatMoney(ev.reportedAmount)}</strong> ·{' '}
                          {ev.paymentMethod || 'Transferencia'} · Fecha est.:{' '}
                          {formatDate(ev.estimatedDate)}
                          {ev.askReceipt ? ' · Pedir comprobante' : ''}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => resolveBankPayment(ev.id, 'confirmado')}
                        >
                          <Landmark size={13} /> Confirmar pago en banco
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            onClose();
                            onOpenClient(ev.clientId);
                          }}
                        >
                          Ir a ficha <ArrowRight size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. Avisos y promesas para hoy */}
          {alerts.todayTasks.length > 0 && (
            <div className="card glow-green">
              <div className="card-header" style={{ background: 'var(--green-soft)' }}>
                <span className="card-title" style={{ color: 'var(--green)' }}>
                  Avisos y llamadas para hoy ({alerts.todayTasks.length})
                </span>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {alerts.todayTasks.map((ev) => {
                  const cli = getClientById(ev.clientId);
                  return (
                    <div
                      key={ev.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                        flexWrap: 'wrap',
                        padding: '10px 12px',
                        border: '1px solid var(--green-border)',
                        borderRadius: 6,
                        background: '#fff',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700 }}>{cli?.name || 'Cliente'}</div>
                        <div style={{ fontSize: 13 }}>{ev.summary}</div>
                        <div className="num" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                          Agendado: {formatDate(ev.remindDate || ev.promisedDate)}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => completeEvent(ev.id)}
                        >
                          <Check size={13} /> Marcar cumplido
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => postponeEvent(ev.id, 1)}
                        >
                          <Clock size={13} /> Posponer +1 día
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => postponeEvent(ev.id, 7)}
                        >
                          <CalendarPlus size={13} /> +7 días (Próx. semana)
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            onClose();
                            onOpenClient(ev.clientId);
                          }}
                        >
                          Ficha <ArrowRight size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. Clientes al 90% o más de su límite */}
          {alerts.nearLimitClients.length > 0 && (
            <div className="card">
              <div className="card-header">
                <span className="card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <AlertTriangle size={15} style={{ color: 'var(--amber)' }} />
                  Clientes al 90% o más de su límite de deuda ({alerts.nearLimitClients.length})
                </span>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {alerts.nearLimitClients.map(({ client, metrics }) => (
                  <div
                    key={client.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      padding: '9px 12px',
                      border: '1px solid var(--border)',
                      borderRadius: 6,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700 }}>{client.name}</div>
                      <div className="num" style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                        Deuda: <strong>{formatMoney(metrics.totalDebt)}</strong> / Límite:{' '}
                        {formatMoney(client.creditLimit)} ({metrics.utilizationPct}%)
                      </div>
                    </div>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        onClose();
                        onOpenClient(client.id);
                      }}
                    >
                      Ir a la ficha <ArrowRight size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-primary" onClick={onClose}>
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}

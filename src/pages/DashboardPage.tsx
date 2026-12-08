import { ArrowRight, AlertTriangle, Landmark, Bell } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatDate, formatMoney } from '../utils/seedData';
import type { NavSection } from '../components/AppShell';

export function DashboardPage({
  onNavigate,
  onOpenSummary,
}: {
  onNavigate: (section: NavSection, clientId?: string) => void;
  onOpenSummary: () => void;
}) {
  const { state, alerts, getClientMetrics, getClientById } = useStore();

  const totalReceivable = state.clients.reduce(
    (acc, c) => acc + getClientMetrics(c.id).totalDebt,
    0
  );
  const totalOverdue = state.clients.reduce(
    (acc, c) => acc + getClientMetrics(c.id).overdueAmount,
    0
  );
  const totalPendingBank = alerts.pendingBankPayments.reduce(
    (acc, e) => acc + Number(e.reportedAmount || 0),
    0
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Resumen operativo — {state.settings.companyName}</h1>
          <p className="page-subtitle">
            Control centralizado de cuentas corrientes, promesas de pago, verificación bancaria y
            personal.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary" onClick={() => onNavigate('clientes')}>
            Ver clientes
          </button>
          <button className="btn btn-primary" onClick={onOpenSummary}>
            Abrir Resumen de Hoy
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Cartera total por cobrar</div>
          <div className="kpi-value num">{formatMoney(totalReceivable)}</div>
          <div className="kpi-meta">{state.clients.length} clientes activos</div>
        </div>
        <div className={`kpi-card ${totalOverdue > 0 ? 'glow-red' : ''}`}>
          <div className="kpi-label">Deuda vencida</div>
          <div className={`kpi-value num ${totalOverdue > 0 ? 'red' : 'green'}`}>
            {formatMoney(totalOverdue)}
          </div>
          <div className="kpi-meta">
            {alerts.brokenPromises.length} promesa(s) incumplida(s)
          </div>
        </div>
        <div className={`kpi-card ${alerts.pendingBankPayments.length > 0 ? 'glow-amber' : ''}`}>
          <div className="kpi-label">Pagos por verificar en banco</div>
          <div
            className={`kpi-value num ${alerts.pendingBankPayments.length > 0 ? 'amber' : 'green'}`}
          >
            {formatMoney(totalPendingBank)}
          </div>
          <div className="kpi-meta">
            {alerts.pendingBankPayments.length} pago(s) informado(s) pendiente(s)
          </div>
        </div>
        <div className={`kpi-card ${alerts.nearLimitClients.length > 0 ? 'glow-amber' : ''}`}>
          <div className="kpi-label">Clientes al 90%+ del límite</div>
          <div className={`kpi-value num ${alerts.nearLimitClients.length > 0 ? 'amber' : 'green'}`}>
            {alerts.nearLimitClients.length}
          </div>
          <div className="kpi-meta">{alerts.todayTasks.length} aviso(s) para hoy</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 18 }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Bell size={15} style={{ color: 'var(--green)' }} /> Agenda inmediata y verificaciones
            </h2>
            <button className="btn btn-secondary btn-sm" onClick={onOpenSummary}>
              Gestionar ahora <ArrowRight size={13} />
            </button>
          </div>
          <div className="table-wrap">
            {alerts.brokenPromises.length +
              alerts.pendingBankPayments.length +
              alerts.todayTasks.length ===
            0 ? (
              <div className="empty-state">No hay alertas pendientes para hoy.</div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th>Tipo</th>
                    <th>Detalle</th>
                    <th className="text-right">Fecha / Monto</th>
                  </tr>
                </thead>
                <tbody>
                  {alerts.brokenPromises.map((ev) => (
                    <tr
                      key={ev.id}
                      className="row-alert-red"
                      style={{ cursor: 'pointer' }}
                      onClick={() => onNavigate('ficha', ev.clientId)}
                    >
                      <td style={{ fontWeight: 600 }}>{getClientById(ev.clientId)?.name}</td>
                      <td>
                        <span className="badge badge-red">Incumplida</span>
                      </td>
                      <td>{ev.summary}</td>
                      <td className="text-right num">
                        <strong>{formatMoney(ev.promisedAmount)}</strong>
                        <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                          {formatDate(ev.promisedDate)}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {alerts.pendingBankPayments.map((ev) => (
                    <tr
                      key={ev.id}
                      className="row-alert-amber"
                      style={{ cursor: 'pointer' }}
                      onClick={() => onNavigate('ficha', ev.clientId)}
                    >
                      <td style={{ fontWeight: 600 }}>{getClientById(ev.clientId)?.name}</td>
                      <td>
                        <span className="badge badge-amber">
                          <Landmark size={11} /> Pendiente de banco
                        </span>
                      </td>
                      <td>{ev.summary}</td>
                      <td className="text-right num">
                        <strong>{formatMoney(ev.reportedAmount)}</strong>
                        <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                          {formatDate(ev.estimatedDate)}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {alerts.todayTasks.map((ev) => (
                    <tr
                      key={ev.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => onNavigate('ficha', ev.clientId)}
                    >
                      <td style={{ fontWeight: 600 }}>{getClientById(ev.clientId)?.name}</td>
                      <td>
                        <span className="badge badge-green">Para hoy</span>
                      </td>
                      <td>{ev.summary}</td>
                      <td className="text-right num">{formatDate(ev.remindDate || ev.promisedDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <AlertTriangle size={15} style={{ color: 'var(--amber)' }} /> Límites de deudores críticos
            </h2>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('clientes')}>
              Ver cartera
            </button>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {state.clients
              .map((c) => ({ c, m: getClientMetrics(c.id) }))
              .sort((a, b) => b.m.utilizationPct - a.m.utilizationPct)
              .slice(0, 5)
              .map(({ c, m }) => {
                const barColor =
                  m.status === 'bloqueado' ? 'red' : m.status === 'alerta' ? 'amber' : 'green';
                return (
                  <div
                    key={c.id}
                    onClick={() => onNavigate('ficha', c.id)}
                    style={{
                      padding: '10px 12px',
                      border: `1px solid ${m.isNearLimit ? 'var(--amber-border)' : 'var(--border)'}`,
                      borderRadius: 7,
                      cursor: 'pointer',
                      background: m.isNearLimit ? '#fffcf5' : '#fafbf9',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <strong style={{ fontSize: 13.5 }}>{c.name}</strong>
                      <span
                        className={`badge ${
                          m.status === 'bloqueado'
                            ? 'badge-red'
                            : m.status === 'alerta'
                            ? 'badge-amber'
                            : 'badge-green'
                        }`}
                      >
                        {m.utilizationPct}% usado
                      </span>
                    </div>
                    <div
                      className="num"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 12,
                        color: 'var(--ink-secondary)',
                        marginTop: 4,
                      }}
                    >
                      <span>Deuda: {formatMoney(m.totalDebt)}</span>
                      <span>Límite: {formatMoney(c.creditLimit)}</span>
                    </div>
                    <div className="credit-bar">
                      <div
                        className={`credit-bar-fill ${barColor}`}
                        style={{ width: `${Math.min(100, m.utilizationPct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { addDaysISO, formatDate, formatMoney, todayISO } from '../utils/seedData';

export function SalesPage({
  globalSearch,
  onOpenClient,
}: {
  globalSearch: string;
  onOpenClient: (clientId: string) => void;
}) {
  const { state, getClientById, getClientMetrics, addSale } = useStore();
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    clientId: '',
    description: '',
    total: '',
    dueDate: addDaysISO(30),
  });

  const selectedClient = state.clients.find((c) => c.id === form.clientId);
  const selectedMetrics = form.clientId ? getClientMetrics(form.clientId) : null;
  const projectedDebt = selectedMetrics ? selectedMetrics.totalDebt + Number(form.total || 0) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clientId || !Number(form.total)) return;
    addSale({
      clientId: form.clientId,
      description: form.description,
      total: Number(form.total),
      dueDate: form.dueDate,
    });
    setShowModal(false);
    setForm({ clientId: '', description: '', total: '', dueDate: addDaysISO(30) });
  };

  const today = todayISO();
  const q = globalSearch.trim().toLowerCase();
  const filtered = state.sales.filter((s) => {
    if (!q) return true;
    const cli = getClientById(s.clientId);
    return (
      s.number.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q) ||
      String(cli?.name || '').toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Ventas y comprobantes</h1>
          <p className="page-subtitle">
            Registro de facturas y comprobantes en cuenta corriente con control de vencimiento.
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={15} /> Nueva venta
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Comprobante</th>
                <th>Cliente</th>
                <th>Detalle</th>
                <th>Emisión</th>
                <th>Vencimiento</th>
                <th>Estado</th>
                <th className="text-right">Total</th>
                <th className="text-right">Saldo</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => {
                const cli = getClientById(s.clientId);
                const rem = Math.max(0, s.total - s.paidAmount);
                const overdue = rem > 0 && s.dueDate < today;
                return (
                  <tr key={s.id} className={overdue ? 'row-alert-red' : ''}>
                    <td className="num" style={{ fontWeight: 700 }}>
                      {s.number}
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => onOpenClient(s.clientId)}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          font: 'inherit',
                          fontWeight: 600,
                          color: 'var(--ink)',
                          cursor: 'pointer',
                        }}
                      >
                        {cli?.name || 'Cliente'}
                      </button>
                    </td>
                    <td>{s.description}</td>
                    <td className="num">{formatDate(s.issueDate)}</td>
                    <td className="num">{formatDate(s.dueDate)}</td>
                    <td>
                      {rem === 0 ? (
                        <span className="badge badge-green">Pagada</span>
                      ) : overdue ? (
                        <span className="badge badge-red">Vencida</span>
                      ) : (
                        <span className="badge badge-neutral">Pendiente</span>
                      )}
                    </td>
                    <td className="text-right num">{formatMoney(s.total)}</td>
                    <td className="text-right num" style={{ fontWeight: 700 }}>
                      {rem > 0 ? formatMoney(rem) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Cargar nueva venta</h3>
              <button className="btn-icon" onClick={() => setShowModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="form-field">
                  <label className="form-label">Cliente *</label>
                  <select
                    className="select"
                    required
                    value={form.clientId}
                    onChange={(e) => {
                      const cli = state.clients.find((c) => c.id === e.target.value);
                      setForm({
                        ...form,
                        clientId: e.target.value,
                        dueDate: addDaysISO(cli?.paymentTermsDays ?? 30),
                      });
                    }}
                  >
                    <option value="">Seleccionar cliente...</option>
                    {state.clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedClient && selectedMetrics && (
                  <div
                    className={`banner ${
                      projectedDebt > selectedClient.creditLimit || selectedMetrics.overdueCount > 0
                        ? 'banner-red'
                        : 'banner-green'
                    }`}
                    style={{ marginBottom: 0, padding: '10px 12px', fontSize: 12.5 }}
                  >
                    <div className="num">
                      Deuda actual: <strong>{formatMoney(selectedMetrics.totalDebt)}</strong> ·
                      Límite: <strong>{formatMoney(selectedClient.creditLimit)}</strong> · Proyectada:{' '}
                      <strong>{formatMoney(projectedDebt)}</strong>
                    </div>
                  </div>
                )}

                <div className="form-field">
                  <label className="form-label">Detalle de mercadería *</label>
                  <input
                    className="input"
                    required
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>
                <div className="form-grid">
                  <div className="form-field">
                    <label className="form-label">Monto total ($) *</label>
                    <input
                      type="number"
                      min="1"
                      required
                      className="input num"
                      value={form.total}
                      onChange={(e) => setForm({ ...form, total: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Fecha de vencimiento</label>
                    <input
                      type="date"
                      className="input num"
                      value={form.dueDate}
                      onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Registrar venta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

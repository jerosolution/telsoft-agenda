import React, { useState } from 'react';
import { Plus, X, Edit2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatDate, formatMoney } from '../utils/seedData';
import type { Client } from '../types/models';

export function ClientsPage({
  globalSearch,
  onOpenClient,
}: {
  globalSearch: string;
  onOpenClient: (clientId: string) => void;
}) {
  const { state, getClientMetrics, addClient, updateClient } = useStore();
  const [statusFilter, setStatusFilter] = useState<'' | 'habilitado' | 'alerta' | 'bloqueado'>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);

  const [form, setForm] = useState({
    name: '',
    taxId: '',
    contactName: '',
    phone: '',
    email: '',
    city: '',
    category: 'Distribuidor',
    creditLimit: '1000000',
    paymentTermsDays: '30',
  });

  const openNew = () => {
    setEditing(null);
    setForm({
      name: '',
      taxId: '',
      contactName: '',
      phone: '',
      email: '',
      city: '',
      category: 'Distribuidor',
      creditLimit: '1000000',
      paymentTermsDays: '30',
    });
    setModalOpen(true);
  };

  const openEdit = (c: Client) => {
    setEditing(c);
    setForm({
      name: c.name,
      taxId: c.taxId,
      contactName: c.contactName,
      phone: c.phone,
      email: c.email,
      city: c.city,
      category: c.category,
      creditLimit: String(c.creditLimit),
      paymentTermsDays: String(c.paymentTermsDays),
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editing) {
      updateClient(editing.id, {
        name: form.name.trim(),
        taxId: form.taxId.trim(),
        contactName: form.contactName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        city: form.city.trim(),
        category: form.category.trim(),
        creditLimit: Math.max(0, Number(form.creditLimit || 0)),
        paymentTermsDays: Math.max(0, Number(form.paymentTermsDays || 30)),
      });
    } else {
      addClient({
        name: form.name.trim(),
        taxId: form.taxId.trim(),
        contactName: form.contactName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        city: form.city.trim(),
        category: form.category.trim(),
        creditLimit: Math.max(0, Number(form.creditLimit || 0)),
        paymentTermsDays: Math.max(0, Number(form.paymentTermsDays || 30)),
      });
    }
    setModalOpen(false);
  };

  const q = globalSearch.trim().toLowerCase();
  const filtered = state.clients.filter((c) => {
    const m = getClientMetrics(c.id);
    if (statusFilter && m.status !== statusFilter) return false;
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.contactName.toLowerCase().includes(q) ||
      c.taxId.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Clientes y Límites de Deudores</h1>
          <p className="page-subtitle">
            Control de cupo de crédito, plazos de cobro, saldos actuales y estado de conciliación.
          </p>
        </div>
        <button className="btn btn-primary" onClick={openNew}>
          <Plus size={15} /> Nuevo cliente
        </button>
      </div>

      <div className="toolbar">
        <div className="filter-pills">
          {[
            { id: '', label: `Todos (${state.clients.length})` },
            { id: 'habilitado', label: 'Habilitados' },
            { id: 'alerta', label: 'En alerta' },
            { id: 'bloqueado', label: 'Bloqueados' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              className={`filter-pill ${statusFilter === f.id ? 'active' : ''}`}
              onClick={() => setStatusFilter(f.id as any)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          {filtered.length === 0 ? (
            <div className="empty-state">No se encontraron clientes con ese criterio.</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Razón social / Ciudad</th>
                  <th>Contacto / Teléfono</th>
                  <th>Estado crédito</th>
                  <th>Deuda / Límite</th>
                  <th className="text-right">Plazo</th>
                  <th>Conciliación</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => {
                  const m = getClientMetrics(c.id);
                  const barColor =
                    m.status === 'bloqueado' ? 'red' : m.status === 'alerta' ? 'amber' : 'green';
                  const rowAlert =
                    m.status === 'bloqueado'
                      ? 'row-alert-red'
                      : m.isNearLimit
                      ? 'row-alert-amber'
                      : '';
                  return (
                    <tr key={c.id} className={rowAlert}>
                      <td>
                        <button
                          type="button"
                          onClick={() => onOpenClient(c.id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            padding: 0,
                            font: 'inherit',
                            fontWeight: 700,
                            color: 'var(--ink)',
                            cursor: 'pointer',
                            textAlign: 'left',
                          }}
                        >
                          {c.name}
                        </button>
                        <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                          {c.taxId ? `${c.taxId} · ` : ''}
                          {c.city || c.category}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 500 }}>{c.contactName || '—'}</div>
                        <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                          {c.phone || c.email || '—'}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            m.status === 'bloqueado'
                              ? 'badge-red'
                              : m.status === 'alerta'
                              ? 'badge-amber'
                              : 'badge-green'
                          }`}
                        >
                          {m.status === 'bloqueado'
                            ? 'Bloqueado'
                            : m.status === 'alerta'
                            ? 'Alerta'
                            : 'Habilitado'}
                        </span>
                        {m.isNearLimit && (
                          <div style={{ fontSize: 11, color: 'var(--red)', fontWeight: 600, marginTop: 3 }}>
                            {m.utilizationPct}% del límite
                          </div>
                        )}
                      </td>
                      <td style={{ minWidth: 195 }}>
                        <div className="num" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                          <strong>{formatMoney(m.totalDebt)}</strong>
                          <span style={{ color: 'var(--ink-muted)' }}>
                            / {formatMoney(c.creditLimit)}
                          </span>
                        </div>
                        <div className="credit-bar">
                          <div
                            className={`credit-bar-fill ${barColor}`}
                            style={{ width: `${Math.min(100, m.utilizationPct)}%` }}
                          />
                        </div>
                      </td>
                      <td className="text-right num">{c.paymentTermsDays} días</td>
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
                        {c.lastReconciledAt && (
                          <div className="num" style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 2 }}>
                            {formatDate(c.lastReconciledAt)}
                          </div>
                        )}
                      </td>
                      <td className="text-right">
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => onOpenClient(c.id)}
                          >
                            Abrir ficha
                          </button>
                          <button
                            className="btn-icon"
                            onClick={() => openEdit(c)}
                            title="Editar cliente"
                          >
                            <Edit2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editing ? 'Editar cliente' : 'Nuevo cliente'}</h3>
              <button className="btn-icon" onClick={() => setModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-field full">
                    <label className="form-label">Razón social *</label>
                    <input
                      className="input"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">CUIT / ID</label>
                    <input
                      className="input"
                      value={form.taxId}
                      onChange={(e) => setForm({ ...form, taxId: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Rubro / Categoría</label>
                    <input
                      className="input"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Contacto principal</label>
                    <input
                      className="input"
                      value={form.contactName}
                      onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Teléfono</label>
                    <input
                      className="input"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Correo electrónico</label>
                    <input
                      type="email"
                      className="input"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Ciudad</label>
                    <input
                      className="input"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Límite de crédito ($) *</label>
                    <input
                      type="number"
                      min="0"
                      required
                      className="input num"
                      value={form.creditLimit}
                      onChange={(e) => setForm({ ...form, creditLimit: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Plazo habitual (días) *</label>
                    <input
                      type="number"
                      min="0"
                      required
                      className="input num"
                      value={form.paymentTermsDays}
                      onChange={(e) => setForm({ ...form, paymentTermsDays: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Guardar cliente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

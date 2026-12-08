import React, { useState } from 'react';
import {
  DollarSign,
  Edit2,
  Plus,
  Check,
  Clock,
  Landmark,
  X,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  CalendarPlus,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { addDaysISO, formatDate, formatMoney, todayISO } from '../utils/seedData';
import type { ClientEvent, EventType, PaymentMethod, ReconciliationState } from '../types/models';

export function ClientDetailPage({
  clientId,
  onBack,
}: {
  clientId: string;
  onBack: () => void;
}) {
  const {
    state,
    getClientById,
    getClientMetrics,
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
  } = useStore();

  const client = getClientById(clientId);
  const metrics = getClientMetrics(clientId);
  const today = todayISO();

  // Tabs inferiores (Ventas / Pagos / Conciliación)
  const [bottomTab, setBottomTab] = useState<'ventas' | 'pagos' | 'conciliacion'>('ventas');

  // Formulario "Registrar Gestión o Acuerdo" (4 tipos exactos)
  const [evType, setEvType] = useState<Exclude<EventType, 'conciliacion'>>('gestion_cobro');
  const [summary, setSummary] = useState('');
  const [notes, setNotes] = useState('');
  // Promesa de pago
  const [promisedAmount, setPromisedAmount] = useState('');
  const [promisedDate, setPromisedDate] = useState(addDaysISO(2));
  // Avisar / Volver a llamar
  const [remindDate, setRemindDate] = useState(today);
  // Pago informado · Verificar en banco
  const [reportedAmount, setReportedAmount] = useState('');
  const [estimatedDate, setEstimatedDate] = useState(today);
  const [bankMethod, setBankMethod] = useState<PaymentMethod>('Transferencia');
  const [askReceipt, setAskReceipt] = useState(true);

  // Modales rápidos
  const [showPayModal, setShowPayModal] = useState(false);
  const [payForm, setPayForm] = useState({
    amount: '',
    method: 'Transferencia' as PaymentMethod,
    reference: '',
    saleId: '',
    notes: '',
  });

  const [showSaleModal, setShowSaleModal] = useState(false);
  const [saleForm, setSaleForm] = useState({
    description: '',
    total: '',
    dueDate: addDaysISO(client?.paymentTermsDays ?? 30),
  });

  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    name: client?.name || '',
    contactName: client?.contactName || '',
    phone: client?.phone || '',
    creditLimit: String(client?.creditLimit || 0),
    paymentTermsDays: String(client?.paymentTermsDays || 30),
  });

  const [editingEv, setEditingEv] = useState<ClientEvent | null>(null);
  const [editEvSummary, setEditEvSummary] = useState('');
  const [editEvNotes, setEditEvNotes] = useState('');

  // Conciliación del cliente
  const [recStatus, setRecStatus] = useState<ReconciliationState>(
    client?.reconciliationStatus || 'conciliado'
  );
  const [recBalance, setRecBalance] = useState(
    String(client?.reconciledBalance ?? metrics.totalDebt)
  );
  const [recNotes, setRecNotes] = useState(client?.reconciliationNotes || '');

  if (!client) {
    return (
      <div className="card">
        <div className="empty-state">
          Cliente no encontrado.{' '}
          <button className="btn btn-secondary btn-sm" onClick={onBack}>
            Volver
          </button>
        </div>
      </div>
    );
  }

  const clientSales = state.sales.filter((s) => s.clientId === client.id);
  const clientPayments = state.payments.filter((p) => p.clientId === client.id);
  const clientEvents = state.events.filter((e) => e.clientId === client.id);

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim()) return;

    if (evType === 'promesa_pago') {
      addEvent({
        clientId: client.id,
        type: 'promesa_pago',
        summary: summary.trim(),
        notes: notes.trim(),
        promisedAmount: Number(promisedAmount || 0),
        promisedDate: promisedDate || today,
        status: 'pendiente',
      });
    } else if (evType === 'aviso_llamar') {
      addEvent({
        clientId: client.id,
        type: 'aviso_llamar',
        summary: summary.trim(),
        notes: notes.trim(),
        remindDate: remindDate || today,
        status: 'pendiente',
      });
    } else if (evType === 'pago_banco') {
      addEvent({
        clientId: client.id,
        type: 'pago_banco',
        summary: summary.trim(),
        notes: notes.trim(),
        reportedAmount: Number(reportedAmount || 0),
        estimatedDate: estimatedDate || today,
        paymentMethod: bankMethod,
        askReceipt,
        bankStatus: 'pendiente_banco',
      });
    } else {
      addEvent({
        clientId: client.id,
        type: 'gestion_cobro',
        summary: summary.trim(),
        notes: notes.trim(),
      });
    }

    setSummary('');
    setNotes('');
    setPromisedAmount('');
    setReportedAmount('');
  };

  const handlePaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number(payForm.amount)) return;
    recordPayment({
      clientId: client.id,
      saleId: payForm.saleId || undefined,
      amount: Number(payForm.amount),
      method: payForm.method,
      reference: payForm.reference,
      notes: payForm.notes,
    });
    setShowPayModal(false);
    setPayForm({ amount: '', method: 'Transferencia', reference: '', saleId: '', notes: '' });
  };

  const handleSaleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number(saleForm.total)) return;
    addSale({
      clientId: client.id,
      description: saleForm.description,
      total: Number(saleForm.total),
      dueDate: saleForm.dueDate,
    });
    setShowSaleModal(false);
    setSaleForm({
      description: '',
      total: '',
      dueDate: addDaysISO(client.paymentTermsDays),
    });
  };

  const handleEditClientSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateClient(client.id, {
      name: editForm.name.trim(),
      contactName: editForm.contactName.trim(),
      phone: editForm.phone.trim(),
      creditLimit: Math.max(0, Number(editForm.creditLimit || 0)),
      paymentTermsDays: Math.max(0, Number(editForm.paymentTermsDays || 30)),
    });
    setShowEditModal(false);
  };

  const bannerClass =
    metrics.status === 'bloqueado'
      ? 'banner-red glow-red'
      : metrics.isNearLimit || metrics.status === 'alerta'
      ? 'banner-amber glow-amber'
      : 'banner-green';

  const barColor =
    metrics.status === 'bloqueado' ? 'red' : metrics.status === 'alerta' ? 'amber' : 'green';

  return (
    <div>
      {/* Breadcrumb */}
      <div className="breadcrumb">
        <span>Finanzas</span>
        <span>/</span>
        <button type="button" onClick={onBack}>
          Clientes
        </button>
        <span>/</span>
        <span>Ficha de cliente</span>
      </div>

      {/* Header con acciones */}
      <div className="page-header">
        <div>
          <h1 className="page-title">{client.name}</h1>
          <p className="page-subtitle">
            {client.taxId ? `CUIT ${client.taxId} · ` : ''}
            Contacto: <strong>{client.contactName || '—'}</strong>
            {client.phone ? ` · ${client.phone}` : ''}
            {client.city ? ` · ${client.city}` : ''}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={() => setShowPayModal(true)}>
            <DollarSign size={15} /> Registrar cobro
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => {
              setEditForm({
                name: client.name,
                contactName: client.contactName,
                phone: client.phone,
                creditLimit: String(client.creditLimit),
                paymentTermsDays: String(client.paymentTermsDays),
              });
              setShowEditModal(true);
            }}
          >
            <Edit2 size={14} /> Editar ficha
          </button>
          <button className="btn btn-secondary" onClick={() => setShowSaleModal(true)}>
            <Plus size={15} /> Cargar venta
          </button>
        </div>
      </div>

      {/* Franja de estado / alerta + barra de progreso */}
      <div className={`banner ${bannerClass}`} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {metrics.status === 'bloqueado' ? (
              <ShieldAlert size={22} />
            ) : metrics.status === 'alerta' ? (
              <AlertTriangle size={22} />
            ) : (
              <ShieldCheck size={22} />
            )}
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>
                {metrics.status === 'bloqueado'
                  ? 'CRÉDITO BLOQUEADO — Deuda vencida o límite superado'
                  : metrics.status === 'alerta'
                  ? 'ALERTA DE CUPO — Cerca del límite de deuda'
                  : 'CUENTA HABILITADA — Dentro del límite de crédito'}
              </div>
              <div className="num" style={{ fontSize: 13, marginTop: 2 }}>
                Deuda actual: <strong>{formatMoney(metrics.totalDebt)}</strong> · Límite:{' '}
                <strong>{formatMoney(client.creditLimit)}</strong> · Disponible:{' '}
                <strong>{formatMoney(metrics.availableCredit)}</strong> · Plazo habitual:{' '}
                <strong>{client.paymentTermsDays} días</strong>
              </div>
            </div>
          </div>
          <div className="num" style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 11.5, opacity: 0.85 }}>Uso de límite</div>
            <div style={{ fontSize: 22, fontWeight: 700 }}>{metrics.utilizationPct}%</div>
          </div>
        </div>
        <div className="credit-bar" style={{ background: 'rgba(0,0,0,0.08)' }}>
          <div
            className={`credit-bar-fill ${barColor}`}
            style={{ width: `${Math.min(100, metrics.utilizationPct)}%` }}
          />
        </div>
      </div>

      {/* 2 Columnas: Registrar Gestión o Acuerdo + Historial de Gestión y Agenda */}
      <div className="two-col" style={{ marginBottom: 18 }}>
        {/* Columna izquierda */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Registrar Gestión o Acuerdo</h2>
          </div>
          <div className="card-body">
            <form onSubmit={handleSaveEvent} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-field">
                <label className="form-label">Tipo de registro</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  {[
                    { id: 'gestion_cobro', label: 'Gestión de cobro' },
                    { id: 'promesa_pago', label: 'Promesa de pago' },
                    { id: 'aviso_llamar', label: 'Avisar / Volver a llamar' },
                    { id: 'pago_banco', label: 'Pago informado · Banco' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`btn btn-sm ${
                        evType === opt.id ? 'btn-primary' : 'btn-secondary'
                      }`}
                      onClick={() => setEvType(opt.id as any)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-field">
                <label className="form-label">Resumen / Detalle *</label>
                <input
                  className="input"
                  required
                  placeholder={
                    evType === 'pago_banco'
                      ? 'Ej: Cliente dice que transfirió ayer pero no mandó ticket'
                      : evType === 'promesa_pago'
                      ? 'Ej: Promete transferir saldo parcial de factura vencida'
                      : evType === 'aviso_llamar'
                      ? 'Ej: Volver a llamar por confirmación de pago'
                      : 'Ej: Se reenvió factura y resumen por WhatsApp'
                  }
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                />
              </div>

              {evType === 'promesa_pago' && (
                <div className="form-grid">
                  <div className="form-field">
                    <label className="form-label">Monto prometido ($) *</label>
                    <input
                      type="number"
                      min="1"
                      required
                      className="input num"
                      value={promisedAmount}
                      onChange={(e) => setPromisedAmount(e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Fecha de pago prometida *</label>
                    <input
                      type="date"
                      required
                      className="input num"
                      value={promisedDate}
                      onChange={(e) => setPromisedDate(e.target.value)}
                    />
                  </div>
                </div>
              )}

              {evType === 'aviso_llamar' && (
                <div className="form-field">
                  <label className="form-label">Fecha del aviso *</label>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${remindDate === today ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setRemindDate(today)}
                    >
                      Hoy
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${
                        remindDate === addDaysISO(1) ? 'btn-primary' : 'btn-secondary'
                      }`}
                      onClick={() => setRemindDate(addDaysISO(1))}
                    >
                      Mañana
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${
                        remindDate === addDaysISO(7) ? 'btn-primary' : 'btn-secondary'
                      }`}
                      onClick={() => setRemindDate(addDaysISO(7))}
                    >
                      +7 días (Semana próxima)
                    </button>
                  </div>
                  <input
                    type="date"
                    required
                    className="input num"
                    value={remindDate}
                    onChange={(e) => setRemindDate(e.target.value)}
                  />
                </div>
              )}

              {evType === 'pago_banco' && (
                <>
                  <div className="form-grid">
                    <div className="form-field">
                      <label className="form-label">Monto informado ($) *</label>
                      <input
                        type="number"
                        min="1"
                        required
                        className="input num"
                        value={reportedAmount}
                        onChange={(e) => setReportedAmount(e.target.value)}
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">Fecha estimada del pago *</label>
                      <input
                        type="date"
                        required
                        className="input num"
                        value={estimatedDate}
                        onChange={(e) => setEstimatedDate(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="form-field">
                    <label className="form-label">Medio</label>
                    <select
                      className="select"
                      value={bankMethod}
                      onChange={(e) => setBankMethod(e.target.value as PaymentMethod)}
                    >
                      <option value="Transferencia">Transferencia</option>
                      <option value="Depósito">Depósito</option>
                      <option value="Cheque">Cheque</option>
                      <option value="Otro">Otro</option>
                    </select>
                  </div>
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      fontSize: 12.5,
                      fontWeight: 600,
                      color: 'var(--ink-secondary)',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={askReceipt}
                      onChange={(e) => setAskReceipt(e.target.checked)}
                    />
                    Pedir comprobante al cliente
                  </label>
                </>
              )}

              <div className="form-field">
                <label className="form-label">Observaciones</label>
                <textarea
                  className="textarea"
                  rows={2}
                  placeholder="Notas adicionales, banco de origen, interlocutor..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                Guardar en historial y agenda
              </button>
            </form>
          </div>
        </div>

        {/* Columna derecha: Historial de Gestión y Agenda */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Historial de Gestión y Agenda ({clientEvents.length})</h2>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {clientEvents.length === 0 ? (
              <div className="empty-state">No hay gestiones registradas para este cliente.</div>
            ) : (
              clientEvents.map((ev) => {
                const isBrokenPromise =
                  ev.type === 'promesa_pago' &&
                  ev.status !== 'cumplida' &&
                  Boolean(ev.promisedDate && ev.promisedDate < today);
                const isPendingBank =
                  ev.type === 'pago_banco' && ev.bankStatus === 'pendiente_banco';

                return (
                  <div
                    key={ev.id}
                    className={isBrokenPromise ? 'glow-red' : isPendingBank ? 'glow-amber' : ''}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 7,
                      border: `1px solid ${
                        isBrokenPromise
                          ? 'var(--red-border)'
                          : isPendingBank
                          ? 'var(--amber-border)'
                          : 'var(--border)'
                      }`,
                      background: isBrokenPromise
                        ? '#fff8f8'
                        : isPendingBank
                        ? '#fffdf6'
                        : '#ffffff',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        flexWrap: 'wrap',
                        marginBottom: 5,
                      }}
                    >
                      <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap' }}>
                        {ev.type === 'gestion_cobro' && (
                          <span className="badge badge-neutral">Gestión de cobro</span>
                        )}
                        {ev.type === 'conciliacion' && (
                          <span className="badge badge-green">Conciliación</span>
                        )}
                        {ev.type === 'promesa_pago' && (
                          <>
                            <span className="badge badge-amber">Promesa de pago</span>
                            {isBrokenPromise && <span className="badge badge-red">Incumplida</span>}
                            {ev.status === 'cumplida' && (
                              <span className="badge badge-green">Cumplida</span>
                            )}
                          </>
                        )}
                        {ev.type === 'aviso_llamar' && (
                          <>
                            <span className="badge badge-green">
                              {ev.remindDate && ev.remindDate > addDaysISO(2)
                                ? 'Avisar próx. semana'
                                : 'Aviso / Llamar'}
                            </span>
                            {ev.status === 'cumplida' && (
                              <span className="badge badge-neutral">Realizado</span>
                            )}
                          </>
                        )}
                        {ev.type === 'pago_banco' && (
                          <>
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
                              <span className="badge badge-red">No encontrado · Pedir comprobante</span>
                            )}
                          </>
                        )}
                      </div>
                      <span className="num" style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                        Reg.: {formatDate(ev.createdAt)}
                      </span>
                    </div>

                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{ev.summary}</div>
                    {ev.notes && (
                      <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 3 }}>
                        {ev.notes}
                      </div>
                    )}

                    <div
                      className="num"
                      style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 5 }}
                    >
                      {ev.type === 'promesa_pago' && (
                        <>
                          Monto prometido: <strong>{formatMoney(ev.promisedAmount)}</strong> · Fecha:{' '}
                          <strong>{formatDate(ev.promisedDate)}</strong>
                        </>
                      )}
                      {ev.type === 'aviso_llamar' && (
                        <>
                          Fecha programada: <strong>{formatDate(ev.remindDate)}</strong>
                        </>
                      )}
                      {ev.type === 'pago_banco' && (
                        <>
                          Informado: <strong>{formatMoney(ev.reportedAmount)}</strong> ·{' '}
                          {ev.paymentMethod} · Est.: {formatDate(ev.estimatedDate)}
                          {ev.askReceipt ? ' · Pedir ticket' : ''}
                        </>
                      )}
                    </div>

                    {/* Acciones interactivas */}
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 9 }}>
                      {isPendingBank && (
                        <>
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => resolveBankPayment(ev.id, 'confirmado')}
                          >
                            <Check size={12} /> Confirmar en banco
                          </button>
                          <button
                            className="btn btn-amber btn-sm"
                            onClick={() =>
                              resolveBankPayment(
                                ev.id,
                                'con_diferencia',
                                undefined,
                                'Monto con diferencia contra extracto'
                              )
                            }
                          >
                            Con diferencia
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() =>
                              resolveBankPayment(
                                ev.id,
                                'no_encontrado',
                                undefined,
                                'No figura en extracto · Pedir comprobante'
                              )
                            }
                          >
                            No encontrado
                          </button>
                        </>
                      )}

                      {(ev.type === 'promesa_pago' || ev.type === 'aviso_llamar') &&
                        ev.status !== 'cumplida' && (
                          <>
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
                              <Clock size={12} /> +1 día
                            </button>
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => postponeEvent(ev.id, 7)}
                            >
                              <CalendarPlus size={12} /> +7 días
                            </button>
                          </>
                        )}

                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setEditingEv(ev);
                          setEditEvSummary(ev.summary);
                          setEditEvNotes(ev.notes);
                        }}
                      >
                        Editar
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Pestañas inferiores: Ventas / Pagos / Conciliación */}
      <div className="card">
        <div className="card-header">
          <div className="filter-pills">
            <button
              type="button"
              className={`filter-pill ${bottomTab === 'ventas' ? 'active' : ''}`}
              onClick={() => setBottomTab('ventas')}
            >
              Ventas ({clientSales.length})
            </button>
            <button
              type="button"
              className={`filter-pill ${bottomTab === 'pagos' ? 'active' : ''}`}
              onClick={() => setBottomTab('pagos')}
            >
              Pagos ({clientPayments.length})
            </button>
            <button
              type="button"
              className={`filter-pill ${bottomTab === 'conciliacion' ? 'active' : ''}`}
              onClick={() => setBottomTab('conciliacion')}
            >
              Conciliación de cuenta
            </button>
          </div>
        </div>

        {bottomTab === 'ventas' && (
          <div className="table-wrap">
            {clientSales.length === 0 ? (
              <div className="empty-state">Sin ventas registradas.</div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Comprobante</th>
                    <th>Emisión</th>
                    <th>Vencimiento</th>
                    <th>Detalle</th>
                    <th>Conciliación</th>
                    <th className="text-right">Total</th>
                    <th className="text-right">Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  {clientSales.map((s) => {
                    const rem = Math.max(0, s.total - s.paidAmount);
                    return (
                      <tr key={s.id}>
                        <td className="num" style={{ fontWeight: 600 }}>
                          {s.number}
                        </td>
                        <td className="num">{formatDate(s.issueDate)}</td>
                        <td className="num">{formatDate(s.dueDate)}</td>
                        <td>{s.description}</td>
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
                        <td className="text-right num">{formatMoney(s.total)}</td>
                        <td className="text-right num" style={{ fontWeight: 700 }}>
                          {rem > 0 ? formatMoney(rem) : <span className="badge badge-green">Pagada</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {bottomTab === 'pagos' && (
          <div className="table-wrap">
            {clientPayments.length === 0 ? (
              <div className="empty-state">Sin pagos registrados.</div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Medio</th>
                    <th>Referencia</th>
                    <th>Notas</th>
                    <th>Conciliación</th>
                    <th className="text-right">Monto</th>
                  </tr>
                </thead>
                <tbody>
                  {clientPayments.map((p) => (
                    <tr key={p.id}>
                      <td className="num">{formatDate(p.date)}</td>
                      <td>{p.method}</td>
                      <td>{p.reference || '—'}</td>
                      <td>{p.notes || '—'}</td>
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
                      <td className="text-right num" style={{ fontWeight: 700, color: 'var(--green)' }}>
                        {formatMoney(p.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {bottomTab === 'conciliacion' && (
          <div className="card-body">
            <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
              <div className="kpi-card">
                <div className="kpi-label">Saldo en sistema</div>
                <div className="kpi-value num">{formatMoney(metrics.totalDebt)}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Último saldo conciliado</div>
                <div className="kpi-value num green">
                  {client.reconciledBalance !== null
                    ? formatMoney(client.reconciledBalance)
                    : 'Sin conciliar'}
                </div>
                <div className="kpi-meta">
                  Última fecha: {formatDate(client.lastReconciledAt)}
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Diferencia contra conciliado</div>
                <div
                  className={`kpi-value num ${
                    client.reconciledBalance !== null &&
                    metrics.totalDebt - client.reconciledBalance !== 0
                      ? 'red'
                      : 'green'
                  }`}
                >
                  {client.reconciledBalance !== null
                    ? formatMoney(metrics.totalDebt - client.reconciledBalance)
                    : '—'}
                </div>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                markClientReconciled(
                  client.id,
                  recStatus,
                  Number(recBalance || 0),
                  recNotes
                );
              }}
              className="form-grid"
              style={{ maxWidth: 680 }}
            >
              <div className="form-field">
                <label className="form-label">Estado de conciliación</label>
                <select
                  className="select"
                  value={recStatus}
                  onChange={(e) => setRecStatus(e.target.value as ReconciliationState)}
                >
                  <option value="conciliado">Conciliado</option>
                  <option value="pendiente">Pendiente</option>
                  <option value="con_diferencia">Con diferencia</option>
                </select>
              </div>
              <div className="form-field">
                <label className="form-label">Saldo conciliado contra papeles/extracto ($)</label>
                <input
                  type="number"
                  className="input num"
                  value={recBalance}
                  onChange={(e) => setRecBalance(e.target.value)}
                />
              </div>
              <div className="form-field full">
                <label className="form-label">Observaciones de conciliación</label>
                <input
                  className="input"
                  placeholder="Ej: Validado contra extracto bancario y fichas físicas..."
                  value={recNotes}
                  onChange={(e) => setRecNotes(e.target.value)}
                />
              </div>
              <div className="form-field full">
                <button type="submit" className="btn btn-primary" style={{ width: 'fit-content' }}>
                  Registrar conciliación de cuenta
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Modal Registrar Cobro */}
      {showPayModal && (
        <div className="modal-backdrop" onClick={() => setShowPayModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Registrar cobro — {client.name}</h3>
              <button className="btn-icon" onClick={() => setShowPayModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handlePaySubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-field">
                    <label className="form-label">Monto recibido ($) *</label>
                    <input
                      type="number"
                      min="1"
                      required
                      className="input num"
                      value={payForm.amount}
                      onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Medio</label>
                    <select
                      className="select"
                      value={payForm.method}
                      onChange={(e) =>
                        setPayForm({ ...payForm, method: e.target.value as PaymentMethod })
                      }
                    >
                      <option value="Transferencia">Transferencia</option>
                      <option value="Depósito">Depósito</option>
                      <option value="Cheque">Cheque</option>
                      <option value="Efectivo">Efectivo</option>
                      <option value="Otro">Otro</option>
                    </select>
                  </div>
                  <div className="form-field full">
                    <label className="form-label">Imputar a comprobante (opcional)</label>
                    <select
                      className="select"
                      value={payForm.saleId}
                      onChange={(e) => setPayForm({ ...payForm, saleId: e.target.value })}
                    >
                      <option value="">Automático (más antiguos primero)</option>
                      {clientSales
                        .filter((s) => s.total > s.paidAmount)
                        .map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.number} — Saldo {formatMoney(s.total - s.paidAmount)}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div className="form-field">
                    <label className="form-label">Referencia / Ticket</label>
                    <input
                      className="input"
                      value={payForm.reference}
                      onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Notas</label>
                    <input
                      className="input"
                      value={payForm.notes}
                      onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowPayModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Confirmar cobro
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Cargar Venta */}
      {showSaleModal && (
        <div className="modal-backdrop" onClick={() => setShowSaleModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Cargar venta — {client.name}</h3>
              <button className="btn-icon" onClick={() => setShowSaleModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-field full">
                    <label className="form-label">Detalle de mercadería *</label>
                    <input
                      className="input"
                      required
                      value={saleForm.description}
                      onChange={(e) => setSaleForm({ ...saleForm, description: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Monto total ($) *</label>
                    <input
                      type="number"
                      min="1"
                      required
                      className="input num"
                      value={saleForm.total}
                      onChange={(e) => setSaleForm({ ...saleForm, total: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Vencimiento</label>
                    <input
                      type="date"
                      className="input num"
                      value={saleForm.dueDate}
                      onChange={(e) => setSaleForm({ ...saleForm, dueDate: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowSaleModal(false)}>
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

      {/* Modal Editar Ficha */}
      {showEditModal && (
        <div className="modal-backdrop" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Editar ficha del cliente</h3>
              <button className="btn-icon" onClick={() => setShowEditModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleEditClientSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-field full">
                    <label className="form-label">Razón social *</label>
                    <input
                      className="input"
                      required
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Contacto</label>
                    <input
                      className="input"
                      value={editForm.contactName}
                      onChange={(e) => setEditForm({ ...editForm, contactName: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Teléfono</label>
                    <input
                      className="input"
                      value={editForm.phone}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Límite de crédito ($)</label>
                    <input
                      type="number"
                      min="0"
                      className="input num"
                      value={editForm.creditLimit}
                      onChange={(e) => setEditForm({ ...editForm, creditLimit: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Plazo habitual (días)</label>
                    <input
                      type="number"
                      min="0"
                      className="input num"
                      value={editForm.paymentTermsDays}
                      onChange={(e) =>
                        setEditForm({ ...editForm, paymentTermsDays: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Guardar cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Editar Evento */}
      {editingEv && (
        <div className="modal-backdrop" onClick={() => setEditingEv(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Editar registro del historial</h3>
              <button className="btn-icon" onClick={() => setEditingEv(null)}>
                <X size={16} />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateEvent(editingEv.id, {
                  summary: editEvSummary.trim(),
                  notes: editEvNotes.trim(),
                });
                setEditingEv(null);
              }}
            >
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="form-field">
                  <label className="form-label">Resumen</label>
                  <input
                    className="input"
                    required
                    value={editEvSummary}
                    onChange={(e) => setEditEvSummary(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Observaciones</label>
                  <textarea
                    className="textarea"
                    rows={3}
                    value={editEvNotes}
                    onChange={(e) => setEditEvNotes(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingEv(null)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

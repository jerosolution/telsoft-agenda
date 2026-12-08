import React, { useState } from 'react';
import { Plus, Lock, Trash2, X, UserPlus, CheckCircle2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { currentPeriodISO, formatDate, formatMoney, todayISO } from '../utils/seedData';
import type { StaffMovementType } from '../types/models';

export function StaffPayrollPage({ globalSearch }: { globalSearch: string }) {
  const {
    state,
    addEmployee,
    updateEmployee,
    addStaffMovement,
    deleteStaffMovement,
    computePayroll,
    closePayrollPeriod,
  } = useStore();

  const [period, setPeriod] = useState(currentPeriodISO());
  const [subTab, setSubTab] = useState<'cierre' | 'movimientos' | 'personal'>('cierre');

  const [showEmpModal, setShowEmpModal] = useState(false);
  const [empForm, setEmpForm] = useState({
    name: '',
    position: '',
    baseSalary: '',
    discountLimit: '',
  });

  const [showMovModal, setShowMovModal] = useState(false);
  const [movForm, setMovForm] = useState({
    employeeId: '',
    type: 'compra' as StaffMovementType,
    date: todayISO(),
    amount: '',
    description: '',
    reference: '',
    settlementMode: 'cierre_sueldo' as 'cierre_sueldo' | 'aparte',
    paymentMethod: 'Efectivo' as 'Efectivo' | 'Transferencia',
  });
  const [movErr, setMovErr] = useState('');

  const [showCloseModal, setShowCloseModal] = useState(false);
  const [closeNotes, setCloseNotes] = useState('');

  const payroll = computePayroll(period);
  const q = globalSearch.trim().toLowerCase();

  const lines = payroll.lines.filter(
    (l) => !q || l.name.toLowerCase().includes(q) || l.position.toLowerCase().includes(q)
  );
  const movements = state.staffMovements
    .filter((m) => m.period === period)
    .filter((m) => {
      if (!q) return true;
      const emp = state.employees.find((e) => e.id === m.employeeId);
      return (
        String(emp?.name || '').toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q)
      );
    });

  const handleSaveEmp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!empForm.name.trim()) return;
    addEmployee({
      name: empForm.name.trim(),
      position: empForm.position.trim() || 'General',
      baseSalary: Math.max(0, Number(empForm.baseSalary || 0)),
      discountLimit: Math.max(0, Number(empForm.discountLimit || 0)),
    });
    setShowEmpModal(false);
    setEmpForm({ name: '', position: '', baseSalary: '', discountLimit: '' });
  };

  const handleSaveMov = (e: React.FormEvent) => {
    e.preventDefault();
    setMovErr('');
    if (!movForm.employeeId || !Number(movForm.amount) || !movForm.description.trim()) {
      setMovErr('Completa trabajador, monto y detalle.');
      return;
    }
    const res = addStaffMovement({
      employeeId: movForm.employeeId,
      period,
      type: movForm.type,
      date: movForm.date,
      amount: Number(movForm.amount),
      description: movForm.description.trim(),
      reference: movForm.reference.trim(),
      settlementMode: movForm.settlementMode,
      paymentMethod: movForm.type === 'pago' ? movForm.paymentMethod : undefined,
    });
    if (!res.ok) {
      setMovErr(res.error || 'No se pudo guardar');
      return;
    }
    setShowMovModal(false);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Personal: Compras, Bonos y Cierre de Sueldos</h1>
          <p className="page-subtitle">
            Control de compras de mercadería de empleados, bonos, pagos parciales y liquidación por
            período.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={() => setShowEmpModal(true)}>
            <UserPlus size={14} /> Nuevo trabajador
          </button>
          {!payroll.isClosed && (
            <>
              <button
                className="btn btn-primary"
                onClick={() => {
                  setMovErr('');
                  setMovForm({
                    employeeId: state.employees[0]?.id || '',
                    type: 'compra',
                    date: todayISO(),
                    amount: '',
                    description: '',
                    reference: '',
                    settlementMode: 'cierre_sueldo',
                    paymentMethod: 'Efectivo',
                  });
                  setShowMovModal(true);
                }}
              >
                <Plus size={14} /> Registrar movimiento
              </button>
              <button className="btn btn-amber" onClick={() => setShowCloseModal(true)}>
                <Lock size={14} /> Cerrar {period}
              </button>
            </>
          )}
        </div>
      </div>

      {payroll.isClosed && (
        <div className="banner banner-green">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={18} />
            <span>
              Período <strong>{period}</strong> cerrado el{' '}
              {formatDate(payroll.closedRecord?.closedAt)}
              {payroll.closedRecord?.notes ? ` — ${payroll.closedRecord.notes}` : ''}
            </span>
          </div>
          <span className="badge badge-green">Cerrado</span>
        </div>
      )}

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Sueldos base ({period})</div>
          <div className="kpi-value num">{formatMoney(payroll.totals.baseSalary)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Bonos al cierre</div>
          <div className="kpi-value num green">+{formatMoney(payroll.totals.bonusesInClose)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Compras a descontar (neto)</div>
          <div className="kpi-value num amber">
            -{formatMoney(payroll.totals.remainingPurchaseDebt)}
          </div>
          <div className="kpi-meta">
            Compras: {formatMoney(payroll.totals.purchasesToDeduct)} · Pagos:{' '}
            {formatMoney(payroll.totals.paymentsApplied)}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Total neto a liquidar</div>
          <div className="kpi-value num green">{formatMoney(payroll.totals.netToPay)}</div>
        </div>
      </div>

      <div className="toolbar">
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <span className="form-label" style={{ margin: 0 }}>
            Período:
          </span>
          <input
            type="month"
            className="input num"
            style={{ width: 155 }}
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          />
        </div>

        <div className="filter-pills">
          <button
            type="button"
            className={`filter-pill ${subTab === 'cierre' ? 'active' : ''}`}
            onClick={() => setSubTab('cierre')}
          >
            Cierre de sueldos
          </button>
          <button
            type="button"
            className={`filter-pill ${subTab === 'movimientos' ? 'active' : ''}`}
            onClick={() => setSubTab('movimientos')}
          >
            Movimientos ({movements.length})
          </button>
          <button
            type="button"
            className={`filter-pill ${subTab === 'personal' ? 'active' : ''}`}
            onClick={() => setSubTab('personal')}
          >
            Trabajadores e historial ({state.employees.length})
          </button>
        </div>
      </div>

      {subTab === 'cierre' && (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Trabajador / Área</th>
                  <th className="text-right">Sueldo base</th>
                  <th className="text-right">+ Bonos</th>
                  <th className="text-right">- Compras sueldo</th>
                  <th className="text-right">Pagos previos</th>
                  <th className="text-right">Saldo compras</th>
                  <th className="text-right">Neto a liquidar</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((l) => (
                  <tr key={l.employeeId}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{l.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{l.position}</div>
                    </td>
                    <td className="text-right num">{formatMoney(l.baseSalary)}</td>
                    <td className="text-right num" style={{ color: 'var(--green)', fontWeight: 600 }}>
                      {l.bonusesInClose > 0 ? `+${formatMoney(l.bonusesInClose)}` : '—'}
                    </td>
                    <td className="text-right num">
                      {l.purchasesToDeduct > 0 ? formatMoney(l.purchasesToDeduct) : '—'}
                    </td>
                    <td className="text-right num" style={{ color: 'var(--green)' }}>
                      {l.paymentsApplied > 0 ? formatMoney(l.paymentsApplied) : '—'}
                    </td>
                    <td className="text-right num" style={{ color: 'var(--amber)', fontWeight: 600 }}>
                      {l.remainingPurchaseDebt > 0 ? `-${formatMoney(l.remainingPurchaseDebt)}` : '—'}
                    </td>
                    <td className="text-right num" style={{ fontWeight: 700, fontSize: 14 }}>
                      {formatMoney(l.netToPay)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'movimientos' && (
        <div className="card">
          <div className="table-wrap">
            {movements.length === 0 ? (
              <div className="empty-state">Sin movimientos en {period}.</div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Trabajador</th>
                    <th>Tipo</th>
                    <th>Detalle / Motivo</th>
                    <th>Modalidad</th>
                    <th className="text-right">Monto</th>
                    {!payroll.isClosed && <th className="text-right">Borrar</th>}
                  </tr>
                </thead>
                <tbody>
                  {movements.map((m) => {
                    const emp = state.employees.find((e) => e.id === m.employeeId);
                    return (
                      <tr key={m.id}>
                        <td className="num">{formatDate(m.date)}</td>
                        <td style={{ fontWeight: 600 }}>{emp?.name}</td>
                        <td>
                          {m.type === 'compra' && <span className="badge badge-amber">Compra</span>}
                          {m.type === 'bono' && <span className="badge badge-green">Bono</span>}
                          {m.type === 'pago' && <span className="badge badge-neutral">Pago</span>}
                        </td>
                        <td>
                          {m.description}
                          {m.reference && (
                            <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                              Comp.: {m.reference}
                            </div>
                          )}
                        </td>
                        <td style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                          {m.type === 'compra' &&
                            (m.settlementMode === 'aparte' ? 'Pago aparte' : 'Descuento en sueldo')}
                          {m.type === 'bono' &&
                            (m.settlementMode === 'aparte' ? 'Aparte' : 'Suma al cierre')}
                          {m.type === 'pago' && `Abono (${m.paymentMethod || 'Efectivo'})`}
                        </td>
                        <td className="text-right num" style={{ fontWeight: 700 }}>
                          {formatMoney(m.amount)}
                        </td>
                        {!payroll.isClosed && (
                          <td className="text-right">
                            <button
                              className="btn-icon"
                              onClick={() => deleteStaffMovement(m.id)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {subTab === 'personal' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Trabajadores</h3>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Área / Puesto</th>
                    <th className="text-right">Sueldo base</th>
                    <th className="text-right">Límite descuento</th>
                    <th>Estado</th>
                    <th className="text-right">Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {state.employees.map((e) => (
                    <tr key={e.id}>
                      <td style={{ fontWeight: 600 }}>{e.name}</td>
                      <td>{e.position}</td>
                      <td className="text-right num">{formatMoney(e.baseSalary)}</td>
                      <td className="text-right num">
                        {e.discountLimit > 0 ? formatMoney(e.discountLimit) : 'Sin tope'}
                      </td>
                      <td>
                        <span className={`badge ${e.active ? 'badge-green' : 'badge-red'}`}>
                          {e.active ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="text-right">
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => updateEmployee(e.id, { active: !e.active })}
                        >
                          {e.active ? 'Desactivar' : 'Reactivar'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Historial de cierres ({state.payrollCloses.length})</h3>
            </div>
            <div className="table-wrap">
              {state.payrollCloses.length === 0 ? (
                <div className="empty-state">Aún no hay períodos cerrados.</div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Período</th>
                      <th>Cerrado el</th>
                      <th className="text-right">Bonos</th>
                      <th className="text-right">Compras netas</th>
                      <th className="text-right">Total liquidado</th>
                      <th className="text-right">Ver</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.payrollCloses.map((c) => (
                      <tr key={c.id}>
                        <td className="num" style={{ fontWeight: 700 }}>
                          {c.period}
                        </td>
                        <td className="num">{formatDate(c.closedAt)}</td>
                        <td className="text-right num" style={{ color: 'var(--green)' }}>
                          +{formatMoney(c.totals.bonusesInClose)}
                        </td>
                        <td className="text-right num" style={{ color: 'var(--amber)' }}>
                          -{formatMoney(c.totals.remainingPurchaseDebt)}
                        </td>
                        <td className="text-right num" style={{ fontWeight: 700 }}>
                          {formatMoney(c.totals.netToPay)}
                        </td>
                        <td className="text-right">
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              setPeriod(c.period);
                              setSubTab('cierre');
                            }}
                          >
                            Ver cierre
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {showEmpModal && (
        <div className="modal-backdrop" onClick={() => setShowEmpModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Nuevo trabajador</h3>
              <button className="btn-icon" onClick={() => setShowEmpModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveEmp}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-field full">
                    <label className="form-label">Nombre completo *</label>
                    <input
                      className="input"
                      required
                      value={empForm.name}
                      onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })}
                    />
                  </div>
                  <div className="form-field full">
                    <label className="form-label">Área / Puesto</label>
                    <input
                      className="input"
                      placeholder="Ej: Ventas, Depósito, Administración"
                      value={empForm.position}
                      onChange={(e) => setEmpForm({ ...empForm, position: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Sueldo base (opcional)</label>
                    <input
                      type="number"
                      min="0"
                      className="input num"
                      value={empForm.baseSalary}
                      onChange={(e) => setEmpForm({ ...empForm, baseSalary: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Límite descuento (opcional)</label>
                    <input
                      type="number"
                      min="0"
                      className="input num"
                      value={empForm.discountLimit}
                      onChange={(e) => setEmpForm({ ...empForm, discountLimit: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEmpModal(false)}>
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

      {showMovModal && (
        <div className="modal-backdrop" onClick={() => setShowMovModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Registrar movimiento ({period})</h3>
              <button className="btn-icon" onClick={() => setShowMovModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveMov}>
              <div className="modal-body">
                {movErr && <div className="banner banner-red">{movErr}</div>}
                <div className="form-grid">
                  <div className="form-field full">
                    <label className="form-label">Trabajador *</label>
                    <select
                      className="select"
                      required
                      value={movForm.employeeId}
                      onChange={(e) => setMovForm({ ...movForm, employeeId: e.target.value })}
                    >
                      <option value="">Seleccionar...</option>
                      {state.employees
                        .filter((e) => e.active)
                        .map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.name} — {e.position}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div className="form-field">
                    <label className="form-label">Tipo *</label>
                    <select
                      className="select"
                      value={movForm.type}
                      onChange={(e) =>
                        setMovForm({ ...movForm, type: e.target.value as StaffMovementType })
                      }
                    >
                      <option value="compra">Compra de empleado</option>
                      <option value="bono">Bono / Premio / Incentivo</option>
                      <option value="pago">Pago / Cancelación parcial</option>
                    </select>
                  </div>
                  <div className="form-field">
                    <label className="form-label">Fecha *</label>
                    <input
                      type="date"
                      required
                      className="input num"
                      value={movForm.date}
                      onChange={(e) => setMovForm({ ...movForm, date: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Monto ($) *</label>
                    <input
                      type="number"
                      min="1"
                      required
                      className="input num"
                      value={movForm.amount}
                      onChange={(e) => setMovForm({ ...movForm, amount: e.target.value })}
                    />
                  </div>
                  {movForm.type !== 'pago' ? (
                    <div className="form-field">
                      <label className="form-label">Modalidad</label>
                      <select
                        className="select"
                        value={movForm.settlementMode}
                        onChange={(e) =>
                          setMovForm({
                            ...movForm,
                            settlementMode: e.target.value as 'cierre_sueldo' | 'aparte',
                          })
                        }
                      >
                        <option value="cierre_sueldo">
                          {movForm.type === 'compra' ? 'Descuento en sueldo' : 'Suma al cierre'}
                        </option>
                        <option value="aparte">
                          {movForm.type === 'compra' ? 'Pago aparte' : 'Se liquida aparte'}
                        </option>
                      </select>
                    </div>
                  ) : (
                    <div className="form-field">
                      <label className="form-label">Medio</label>
                      <select
                        className="select"
                        value={movForm.paymentMethod}
                        onChange={(e) =>
                          setMovForm({
                            ...movForm,
                            paymentMethod: e.target.value as 'Efectivo' | 'Transferencia',
                          })
                        }
                      >
                        <option value="Efectivo">Efectivo</option>
                        <option value="Transferencia">Transferencia</option>
                      </select>
                    </div>
                  )}
                  <div className="form-field full">
                    <label className="form-label">Detalle / Concepto *</label>
                    <input
                      className="input"
                      required
                      value={movForm.description}
                      onChange={(e) => setMovForm({ ...movForm, description: e.target.value })}
                    />
                  </div>
                  <div className="form-field full">
                    <label className="form-label">Comprobante / Referencia</label>
                    <input
                      className="input"
                      value={movForm.reference}
                      onChange={(e) => setMovForm({ ...movForm, reference: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowMovModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Guardar movimiento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCloseModal && (
        <div className="modal-backdrop" onClick={() => setShowCloseModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Cerrar período {period}</h3>
              <button className="btn-icon" onClick={() => setShowCloseModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                closePayrollPeriod(period, closeNotes);
                setShowCloseModal(false);
                setCloseNotes('');
              }}
            >
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="banner banner-amber" style={{ marginBottom: 0 }}>
                  Se guardará el cierre definitivo de <strong>{period}</strong> por{' '}
                  <strong>{formatMoney(payroll.totals.netToPay)}</strong> y quedará bloqueado para
                  edición.
                </div>
                <div className="form-field">
                  <label className="form-label">Observaciones del cierre</label>
                  <input
                    className="input"
                    value={closeNotes}
                    onChange={(e) => setCloseNotes(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCloseModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Confirmar cierre
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

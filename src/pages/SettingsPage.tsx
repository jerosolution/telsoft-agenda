import React, { useRef, useState } from 'react';
import { Volume2, Bell, Sparkles, Download, Upload, FileSpreadsheet, RotateCcw } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { requestBrowserNotificationPermission, sendBrowserNotification } from '../utils/sound';
import { exportClientsCsv, exportJsonBackup } from '../utils/exportUtils';

export function SettingsPage() {
  const {
    state,
    getClientMetrics,
    updateSettings,
    importBackup,
    resetToSeed,
    triggerTestSoundAndLight,
  } = useStore();
  const [notifStatus, setNotifStatus] = useState<string>(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );
  const [msg, setMsg] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleEnableBrowserNotif = async () => {
    const perm = await requestBrowserNotificationPermission();
    setNotifStatus(perm);
    if (perm === 'granted') {
      updateSettings({ notificationsEnabled: true });
      sendBrowserNotification(
        'Telsoft Agenda',
        'Notificaciones activadas correctamente para tus alertas de cobranza.'
      );
      setMsg('Notificaciones del navegador activadas.');
    } else if (perm === 'denied') {
      setMsg('El navegador tiene bloqueadas las notificaciones para este sitio.');
    } else {
      setMsg('Tu navegador no soporta Web Notifications API.');
    }
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importBackup(String(reader.result || ''));
      setMsg(res.ok ? 'Respaldo restaurado correctamente.' : res.error || 'Error al importar');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Configuración y Respaldos</h1>
          <p className="page-subtitle">
            Sonidos de alerta, notificaciones del navegador, datos de empresa y respaldo de datos.
          </p>
        </div>
      </div>

      {msg && (
        <div className="banner banner-green">
          <span>{msg}</span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Alertas, Sonido y Notificaciones</h2>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <span>
                <strong>Sonido de alertas (Web Audio API)</strong>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                  Tono suave al abrir si hay pendientes y tono de alerta para vencidos.
                </div>
              </span>
              <input
                type="checkbox"
                checked={state.settings.soundEnabled}
                onChange={(e) => updateSettings({ soundEnabled: e.target.checked })}
              />
            </label>

            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <span>
                <strong>Abrir "Resumen de Hoy" al iniciar</strong>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                  Muestra automáticamente el panel interactivo si existen pendientes.
                </div>
              </span>
              <input
                type="checkbox"
                checked={state.settings.showSummaryOnStart}
                onChange={(e) => updateSettings({ showSummaryOnStart: e.target.checked })}
              />
            </label>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 6 }}>
              <button className="btn btn-primary" onClick={triggerTestSoundAndLight}>
                <Sparkles size={14} /> Probar sonido y luz
              </button>
              <button className="btn btn-secondary" onClick={handleEnableBrowserNotif}>
                <Bell size={14} />{' '}
                {notifStatus === 'granted'
                  ? 'Notificaciones activas'
                  : 'Activar notificaciones del navegador'}
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => updateSettings({ soundEnabled: !state.settings.soundEnabled })}
              >
                <Volume2 size={14} />{' '}
                {state.settings.soundEnabled ? 'Silenciar' : 'Activar sonido'}
              </button>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Empresa y Respaldo de Datos</h2>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-field">
              <label className="form-label">Nombre de la empresa</label>
              <input
                className="input"
                value={state.settings.companyName}
                onChange={(e) => updateSettings({ companyName: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={() => exportJsonBackup(state)}>
                <Download size={14} /> Exportar respaldo (JSON)
              </button>
              <button className="btn btn-secondary" onClick={() => fileRef.current?.click()}>
                <Upload size={14} /> Importar respaldo
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                style={{ display: 'none' }}
                onChange={handleImport}
              />
              <button
                className="btn btn-secondary"
                onClick={() => exportClientsCsv(state.clients, getClientMetrics)}
              >
                <FileSpreadsheet size={14} /> Exportar reporte a Excel (CSV)
              </button>
            </div>

            <div style={{ paddingTop: 10, borderTop: '1px solid var(--border)' }}>
              <button
                className="btn btn-danger btn-sm"
                onClick={() => {
                  if (window.confirm('¿Restaurar los datos de ejemplo de Telsoft Agenda?')) {
                    resetToSeed();
                    setMsg('Datos de ejemplo restaurados.');
                  }
                }}
              >
                <RotateCcw size={13} /> Restaurar datos de ejemplo
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useRef } from 'react';
import {
  LayoutDashboard,
  Users,
  FileText,
  Landmark,
  Briefcase,
  Scale,
  Settings,
  Bell,
  Search,
  Volume2,
  VolumeX,
  Sparkles,
  Download,
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  Sun,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { exportClientsCsv, exportJsonBackup } from '../utils/exportUtils';

export type NavSection =
  | 'resumen'
  | 'clientes'
  | 'ficha'
  | 'ventas'
  | 'finanzas'
  | 'personal'
  | 'conciliacion'
  | 'configuracion';

interface AppShellProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection, clientId?: string) => void;
  globalSearch: string;
  onGlobalSearchChange: (v: string) => void;
  onOpenSummary: () => void;
  children: React.ReactNode;
}

export function AppShell({
  activeSection,
  onNavigate,
  globalSearch,
  onGlobalSearchChange,
  onOpenSummary,
  children,
}: AppShellProps) {
  const {
    state,
    alerts,
    testFlashActive,
    getClientMetrics,
    updateSettings,
    importBackup,
    triggerTestSoundAndLight,
  } = useStore();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const hasAlerts = alerts.totalCount > 0 || testFlashActive;
  const glowClass = testFlashActive
    ? 'glow-amber'
    : alerts.hasCritical
    ? 'glow-red'
    : alerts.totalCount > 0
    ? 'glow-amber'
    : '';

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importBackup(String(reader.result || ''));
      if (!res.ok) {
        alert(res.error || 'Error al importar respaldo');
      } else {
        alert('Respaldo importado correctamente.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const navItems: { id: NavSection; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'resumen', label: 'Resumen', icon: <LayoutDashboard size={16} /> },
    {
      id: 'clientes',
      label: 'Clientes y Límites',
      icon: <Users size={16} />,
      badge: alerts.nearLimitClients.length || undefined,
    },
    { id: 'ventas', label: 'Ventas y comprobantes', icon: <FileText size={16} /> },
    {
      id: 'finanzas',
      label: 'Finanzas y límites',
      icon: <Landmark size={16} />,
      badge: alerts.brokenPromises.length + alerts.todayTasks.length || undefined,
    },
    { id: 'personal', label: 'Personal y sueldos', icon: <Briefcase size={16} /> },
    {
      id: 'conciliacion',
      label: 'Conciliación bancaria',
      icon: <Scale size={16} />,
      badge: alerts.pendingBankPayments.length || undefined,
    },
    { id: 'configuracion', label: 'Configuración', icon: <Settings size={16} /> },
  ];

  const savedTime = new Date(state.lastSavedAt).toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark">TA</div>
          <div>
            <div className="brand-name">Telsoft Agenda</div>
            <div className="brand-sub">{state.settings.companyName}</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">Gestión administrativa</div>
          {navItems.map((item) => {
            const isActive =
              activeSection === item.id || (activeSection === 'ficha' && item.id === 'clientes');
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-btn ${isActive ? 'active' : ''}`}
                onClick={() => onNavigate(item.id)}
              >
                <span className="nav-btn-left">
                  {item.icon}
                  {item.label}
                </span>
                {item.badge ? (
                  <span className="badge badge-red num" style={{ padding: '1px 6px', fontSize: 11 }}>
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div
          style={{
            padding: '12px 14px',
            borderTop: '1px solid var(--border)',
            background: '#fafbf9',
            fontSize: 11.5,
            color: 'var(--ink-muted)',
          }}
        >
          <div style={{ fontWeight: 600, color: 'var(--ink-secondary)' }}>Telsoft Administración</div>
          <div>Finanzas, Cobranzas y Personal</div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-search">
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--ink-muted)',
              }}
            />
            <input
              className="input"
              style={{ paddingLeft: 32 }}
              placeholder="Buscar cliente, comprobante o gestión..."
              value={globalSearch}
              onChange={(e) => onGlobalSearchChange(e.target.value)}
            />
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => updateSettings({ soundEnabled: !state.settings.soundEnabled })}
              title={state.settings.soundEnabled ? 'Silenciar sonidos' : 'Activar sonidos'}
            >
              {state.settings.soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
              {state.settings.soundEnabled ? 'Sonido activado' : 'Silenciado'}
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={triggerTestSoundAndLight}
            >
              <Sparkles size={14} /> Probar sonido y luz
            </button>

            <button
              type="button"
              className={`bell-btn ${hasAlerts ? glowClass : ''}`}
              onClick={onOpenSummary}
              title="Ver notificaciones y alertas pendientes"
            >
              <Bell size={17} />
              {alerts.totalCount > 0 && <span className="bell-count num">{alerts.totalCount}</span>}
            </button>

            <button
              type="button"
              className={`btn btn-primary btn-sm ${hasAlerts ? glowClass : ''}`}
              onClick={onOpenSummary}
            >
              <Sun size={14} /> Resumen de Hoy ({alerts.totalCount})
            </button>
          </div>
        </header>

        <main className="page-content">{children}</main>

        <footer className="bottom-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={14} style={{ color: 'var(--green)' }} />
            <span>
              Sincronizado localmente (<strong className="num">{savedTime}</strong>) · Datos
              guardados en navegador
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => exportJsonBackup(state)}
            >
              <Download size={13} /> Respaldo JSON
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={13} /> Importar respaldo
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              style={{ display: 'none' }}
              onChange={handleImportFile}
            />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => exportClientsCsv(state.clients, getClientMetrics)}
            >
              <FileSpreadsheet size={13} /> Exportar Excel (CSV)
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

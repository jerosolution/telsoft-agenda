import { useEffect, useRef, useState } from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { AppShell, type NavSection } from './components/AppShell';
import { TodaySummaryModal } from './components/TodaySummaryModal';
import { DashboardPage } from './pages/DashboardPage';
import { ClientsPage } from './pages/ClientsPage';
import { ClientDetailPage } from './pages/ClientDetailPage';
import { SalesPage } from './pages/SalesPage';
import { FinancePage } from './pages/FinancePage';
import { BankReconciliationPage } from './pages/BankReconciliationPage';
import { StaffPayrollPage } from './pages/StaffPayrollPage';
import { SettingsPage } from './pages/SettingsPage';

function TelsoftAppInner() {
  const { state, alerts } = useStore();
  const [section, setSection] = useState<NavSection>('resumen');
  const [selectedClientId, setSelectedClientId] = useState<string>(
    state.clients[0]?.id || 'cli-agro'
  );
  const [globalSearch, setGlobalSearch] = useState('');
  const [summaryOpen, setSummaryOpen] = useState(false);
  const openedOnceRef = useRef(false);

  // Abrir automáticamente "Resumen de Hoy" al iniciar si hay pendientes
  useEffect(() => {
    if (openedOnceRef.current) return;
    openedOnceRef.current = true;
    if (state.settings.showSummaryOnStart && alerts.totalCount > 0) {
      setSummaryOpen(true);
    }
  }, [state.settings.showSummaryOnStart, alerts.totalCount]);

  const navigate = (nextSection: NavSection, clientId?: string) => {
    if (clientId) setSelectedClientId(clientId);
    setSection(nextSection);
  };

  const openClient = (clientId: string) => {
    setSelectedClientId(clientId);
    setSection('ficha');
  };

  return (
    <AppShell
      activeSection={section}
      onNavigate={navigate}
      globalSearch={globalSearch}
      onGlobalSearchChange={setGlobalSearch}
      onOpenSummary={() => setSummaryOpen(true)}
    >
      {section === 'resumen' && (
        <DashboardPage onNavigate={navigate} onOpenSummary={() => setSummaryOpen(true)} />
      )}
      {section === 'clientes' && (
        <ClientsPage globalSearch={globalSearch} onOpenClient={openClient} />
      )}
      {section === 'ficha' && (
        <ClientDetailPage
          clientId={selectedClientId}
          onBack={() => setSection('clientes')}
        />
      )}
      {section === 'ventas' && (
        <SalesPage globalSearch={globalSearch} onOpenClient={openClient} />
      )}
      {section === 'finanzas' && (
        <FinancePage globalSearch={globalSearch} onOpenClient={openClient} />
      )}
      {section === 'conciliacion' && (
        <BankReconciliationPage globalSearch={globalSearch} onOpenClient={openClient} />
      )}
      {section === 'personal' && <StaffPayrollPage globalSearch={globalSearch} />}
      {section === 'configuracion' && <SettingsPage />}

      <TodaySummaryModal
        open={summaryOpen}
        onClose={() => setSummaryOpen(false)}
        onOpenClient={openClient}
      />
    </AppShell>
  );
}

export function App() {
  return (
    <StoreProvider>
      <TelsoftAppInner />
    </StoreProvider>
  );
}

export default App;

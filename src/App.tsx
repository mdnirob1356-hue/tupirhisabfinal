import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StoreProvider, useStore } from './context/StoreContext';
import { AuthFlow } from './screens/AuthFlow';
import { Calculator } from './screens/Calculator';
import { DailyEntry } from './screens/DailyEntry';
import { History } from './screens/History';
import { HomeDashboard } from './screens/HomeDashboard';
import { MoneyLedger } from './screens/MoneyLedger';
import { ProductCodes } from './screens/ProductCodes';
import { Settings } from './screens/Settings';
import { StaffDirectory } from './screens/StaffDirectory';
import { StaffManagement } from './screens/StaffManagement';
import { StockSummary } from './screens/StockSummary';
import { NotebookScreen } from './screens/NotebookScreen';

function ActiveScreen() {
  const { route } = useStore();

  switch (route) {
    case 'staff-stock':
      return <StaffDirectory />;
    case 'staff-manage':
      return <StaffManagement />;
    case 'daily-entry':
      return <DailyEntry />;
    case 'money-ledger':
      return <MoneyLedger />;
    case 'product-codes':
      return <ProductCodes />;
    case 'stock-summary':
      return <StockSummary />;
    case 'calculator':
      return <Calculator />;
    case 'history':
      return <History />;
    case 'notes':
      return <NotebookScreen />;
    case 'settings':
      return <Settings />;
    case 'home':
    default:
      return <HomeDashboard />;
  }
}

function AuthGate() {
  const { user, authReady } = useStore();

  if (!authReady) {
    return (
      <div className="auth-canvas min-h-screen w-full flex flex-col items-center justify-center p-page-margin gap-5">
        <div className="auth-squircle w-24 h-24 rounded-[28px] flex items-center justify-center p-4 animate-pulse">
          <img
            src="/icon.svg"
            alt="টুপির হিসাব"
            className="w-full h-full object-contain rounded-[16px]"
          />
        </div>
        <span className="auth-subtle-text font-label text-[13px] font-medium">
          লোড হচ্ছে...
        </span>
      </div>
    );
  }

  if (!user) {
    return <AuthFlow />;
  }

  return (
    <AppShell>
      <ActiveScreen />
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <AuthGate />
      </StoreProvider>
    </ErrorBoundary>
  );
}

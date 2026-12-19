import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import { I18nProvider } from '@/lib/i18nContext';

// Pages
import Landing from '@/pages/Landing';

// Omni layout + pages
import OmniLayout from '@/components/omni/OmniLayout';
import OmniDashboard from '@/pages/omni/OmniDashboard';
import OmniInventory from '@/pages/omni/OmniInventory';
import OmniSchedules from '@/pages/omni/OmniSchedules';
import OmniTimekeeping from '@/pages/omni/OmniTimekeeping';
import OmniTeam from '@/pages/omni/OmniTeam';
import OmniNetwork from '@/pages/omni/OmniNetwork';
import OmniFinance from '@/pages/omni/OmniFinance';
import OmniCashControl from '@/pages/omni/OmniCashControl';
import OmniReservations from '@/pages/omni/OmniReservations';
import OmniChat from '@/pages/omni/OmniChat';
import OmniTasks from '@/pages/omni/OmniTasks';

import OmniAnalytics from '@/pages/omni/OmniAnalytics';
import OmniSuppliers from '@/pages/omni/OmniSuppliers';
import OmniInventoryAdvisor from '@/pages/omni/OmniInventoryAdvisor';

// Tap layout + pages
import TapLayout from '@/components/tap/TapLayout';
import TapHome from '@/pages/tap/TapHome';
import TapTimekeeping from '@/pages/tap/TapTimekeeping';
import TapSchedule from '@/pages/tap/TapSchedule';
import TapInventory from '@/pages/tap/TapInventory';
import TapProfile from '@/pages/tap/TapProfile';
import TapChat from '@/pages/tap/TapChat';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      navigateToLogin();
      return null;
    }
  }

  return (
    <Routes>
      <Route path="/" element={<Landing />} />

      {/* OmniOperations */}
      <Route path="/omni" element={<OmniLayout />}>
        <Route index element={<OmniDashboard />} />
        <Route path="inventory" element={<OmniInventory />} />
        <Route path="schedules" element={<OmniSchedules />} />
        <Route path="timekeeping" element={<OmniTimekeeping />} />
        <Route path="team" element={<OmniTeam />} />
        <Route path="network" element={<OmniNetwork />} />
        <Route path="finance" element={<OmniFinance />} />
        <Route path="cash-control" element={<OmniCashControl />} />
        <Route path="reservations" element={<OmniReservations />} />
        <Route path="chat" element={<OmniChat />} />
        <Route path="tasks" element={<OmniTasks />} />
        <Route path="analytics" element={<OmniAnalytics />} />
        <Route path="suppliers" element={<OmniSuppliers />} />
        <Route path="inventory-advisor" element={<OmniInventoryAdvisor />} />
      </Route>

      {/* Tap Work */}
      <Route path="/tap" element={<TapLayout />}>
        <Route index element={<TapHome />} />
        <Route path="timekeeping" element={<TapTimekeeping />} />
        <Route path="schedule" element={<TapSchedule />} />
        <Route path="inventory" element={<TapInventory />} />
        <Route path="profile" element={<TapProfile />} />
        <Route path="chat" element={<TapChat />} />
      </Route>

      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <I18nProvider>
          <Router>
            <AuthenticatedApp />
          </Router>
          <Toaster />
        </I18nProvider>
      </QueryClientProvider>
    </AuthProvider>
  );
}

export default App;
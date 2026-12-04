import { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { useAuthStore } from './store/authStore';
import { apiService } from './services/api';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import LoginForm from './components/LoginForm';
import InitialSetupScreen from './components/InitialSetupScreen';
import PartnerSetupModal from './components/PartnerSetupModal';
import type { AppSetupStatus } from './types/api';
import Dashboard from './pages/Dashboard';
import Reports from './pages/Reports';
import Clients from './pages/Clients';
import ClientDetails from './pages/ClientDetails';
import Services from './pages/Services';
import Orders from './pages/Orders';
import Inventory from './pages/Inventory';
import Settings from './pages/Settings';
import About from './pages/About';
import MyProfile from './pages/MyProfile';
import UserProfile from './pages/UserProfile';
import Notifications from './pages/Notifications';
import Expenses from './pages/Expenses';

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function AppContent() {
  const { role } = useAuthStore();
  const [dismissedSetup, setDismissedSetup] = useState(false);
  const canSetupPartners = role === 'Owner' || role === 'Admin';

  const { data: setupStatus } = useQuery({
    queryKey: ['partnerSetupStatus'],
    queryFn: () => apiService.getPartnerSetupStatus(),
    enabled: canSetupPartners,
  });

  const showSetupModal = canSetupPartners && setupStatus && !setupStatus.isConfigured && !dismissedSetup;

  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={
            <ProtectedRoute allowedRoles={['Owner', 'Admin', 'Accountant']}>
              <Dashboard />
            </ProtectedRoute>
          } />
          <Route path="/reports" element={
            <ProtectedRoute allowedRoles={['Owner', 'Admin', 'Accountant']}>
              <Reports />
            </ProtectedRoute>
          } />
          <Route path="/clients" element={
            <ProtectedRoute allowedRoles={['Owner', 'Admin', 'Accountant']}>
              <Clients />
            </ProtectedRoute>
          } />
          <Route path="/clients/:id" element={
            <ProtectedRoute allowedRoles={['Owner', 'Admin', 'Accountant']}>
              <ClientDetails />
            </ProtectedRoute>
          } />
          <Route path="/services" element={
            <ProtectedRoute allowedRoles={['Owner', 'Admin']}>
              <Services />
            </ProtectedRoute>
          } />
          <Route path="/orders" element={
            <ProtectedRoute allowedRoles={['Owner', 'Admin', 'Accountant']}>
              <Orders />
            </ProtectedRoute>
          } />
          <Route path="/inventory" element={
            <ProtectedRoute allowedRoles={['Owner', 'Admin', 'Accountant']}>
              <Inventory />
            </ProtectedRoute>
          } />
          <Route path="/expenses" element={
            <ProtectedRoute allowedRoles={['Owner', 'Admin', 'Accountant']}>
              <Expenses />
            </ProtectedRoute>
          } />
          <Route path="/settings" element={<Settings />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/my-profile" element={<MyProfile />} />
          <Route path="/user-profile/:id" element={
            <ProtectedRoute allowedRoles={['Owner', 'Admin', 'Accountant']}>
              <UserProfile />
            </ProtectedRoute>
          } />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<Navigate to="/my-profile" replace />} />
        </Routes>
      </Layout>
      <PartnerSetupModal
        isOpen={Boolean(showSetupModal)}
        onClose={() => setDismissedSetup(true)}
        allowSkip={true}
      />
    </Router>
  );
}

function AppShell() {
  const { isAuthenticated, initializeAuth } = useAuthStore();

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  const { data: appSetupStatus, isLoading: setupLoading } = useQuery<AppSetupStatus>({
    queryKey: ['appSetupStatus'],
    queryFn: () => apiService.getAppSetupStatus(),
    retry: 1,
  });

  if (setupLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="inline-block h-10 w-10 animate-spin rounded-full border-4 border-solid border-primary-600 border-r-transparent"></div>
      </div>
    );
  }

  if (appSetupStatus && (!appSetupStatus.isActivated || !appSetupStatus.isPartnersConfigured)) {
    return <InitialSetupScreen initialStatus={appSetupStatus} />;
  }

  if (!isAuthenticated) {
    return <LoginForm />;
  }

  return <AppContent />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppShell />
    </QueryClientProvider>
  );
}

export default App;

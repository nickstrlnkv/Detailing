import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from './store/authStore';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import LoginForm from './components/LoginForm';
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

function App() {
  const { isAuthenticated, initializeAuth } = useAuthStore();

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  if (!isAuthenticated) {
    return <LoginForm />;
  }

  return (
    <QueryClientProvider client={queryClient}>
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
      </Router>
    </QueryClientProvider>
  );
}

export default App;

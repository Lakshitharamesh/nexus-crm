import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import AppShell from './components/layout/AppShell';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import DashboardPage from './pages/dashboard/DashboardPage';
import LeadsPage from './pages/leads/LeadsPage';
import CustomersPage from './pages/customers/CustomersPage';
import CustomerProfilePage from './pages/customers/CustomerProfilePage';
import PipelinePage from './pages/pipeline/PipelinePage';
import TasksPage from './pages/tasks/TasksPage';
import EmployeesPage from './pages/employees/EmployeesPage';
import CommunicationCenterPage from './pages/communication/CommunicationCenterPage';
import ReportsPage from './pages/reports/ReportsPage';
import SettingsPage from './pages/settings/SettingsPage';

function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FB]">
        <div className="h-8 w-8 rounded-full border-2 border-navy-800 border-t-transparent animate-spin" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route
                path="leads"
                element={
                  <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'CRM_ADMIN', 'SALES_MANAGER', 'SALES_REP']}>
                    <LeadsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="customers" element={<CustomersPage />} />
              <Route path="customers/:id" element={<CustomerProfilePage />} />
              <Route
                path="pipeline"
                element={
                  <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'CRM_ADMIN', 'SALES_MANAGER', 'SALES_REP']}>
                    <PipelinePage />
                  </ProtectedRoute>
                }
              />
              <Route path="tasks" element={<TasksPage />} />
              <Route path="communication" element={<CommunicationCenterPage />} />
              <Route
                path="employees"
                element={
                  <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'CRM_ADMIN', 'SALES_MANAGER']}>
                    <EmployeesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="reports"
                element={
                  <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'CRM_ADMIN', 'SALES_MANAGER']}>
                    <ReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="settings"
                element={
                  <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'CRM_ADMIN']}>
                    <SettingsPage />
                  </ProtectedRoute>
                }
              />
            </Route>
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

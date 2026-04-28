import { Navigate, Route, Routes } from 'react-router-dom';

import { hasValidSession, useAuthStore } from './auth/authStore';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import RoleGuard from './components/RoleGuard';
import AttendancePage from './pages/AttendancePage';
import BulkUploadPage from './pages/BulkUploadPage';
import ChangePasswordPage from './pages/ChangePasswordPage';
import DashboardPage from './pages/DashboardPage';
import LeavesPage from './pages/LeavesPage';
import LeaveLedgerPage from './pages/LeaveLedgerPage';
import LeavePoliciesPage from './pages/LeavePoliciesPage';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';
import SuperAdminDashboardPage from './pages/SuperAdminDashboardPage';
import TenantPage from './pages/TenantPage';
import TenantUsersPage from './pages/TenantUsersPage';
import UsersPage from './pages/UsersPage';
import { getDefaultRouteForRole } from './utils/role';

const HomeRedirect = () => {
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const isAuthenticated = useAuthStore(hasValidSession);
  const role = useAuthStore((state) => state.role);
  const mustChangePassword = useAuthStore((state) => state.mustChangePassword);

  if (!hasHydrated) {
    return null;
  }

  return (
    <Navigate
      to={isAuthenticated ? (mustChangePassword ? '/change-password' : getDefaultRouteForRole(role)) : '/login'}
      replace
    />
  );
};

const NotFoundRedirect = () => {
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const isAuthenticated = useAuthStore(hasValidSession);
  const role = useAuthStore((state) => state.role);
  const mustChangePassword = useAuthStore((state) => state.mustChangePassword);

  if (!hasHydrated) {
    return null;
  }

  return (
    <Navigate
      to={isAuthenticated ? (mustChangePassword ? '/change-password' : getDefaultRouteForRole(role)) : '/login'}
      replace
    />
  );
};

const App = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="change-password" element={<ChangePasswordPage />} />
        <Route path="reset-password" element={<Navigate to="/change-password" replace />} />

        <Route element={<Layout />}>
          <Route index element={<HomeRedirect />} />

          <Route
            path="tenants"
            element={
              <RoleGuard allowedRoles={['SUPER_ADMIN']}>
                <TenantPage />
              </RoleGuard>
            }
          />

          <Route
            path="super-admin/dashboard"
            element={
              <RoleGuard allowedRoles={['SUPER_ADMIN']}>
                <SuperAdminDashboardPage />
              </RoleGuard>
            }
          />

          <Route
            path="super-admin/tenants/:tenantId/users"
            element={
              <RoleGuard allowedRoles={['SUPER_ADMIN']}>
                <TenantUsersPage />
              </RoleGuard>
            }
          />

          <Route
            path="dashboard"
            element={
              <RoleGuard allowedRoles={['ADMIN', 'HR', 'EMPLOYEE']}>
                <DashboardPage />
              </RoleGuard>
            }
          />

          <Route
            path="attendance"
            element={
              <RoleGuard allowedRoles={['ADMIN', 'HR', 'EMPLOYEE']}>
                <AttendancePage />
              </RoleGuard>
            }
          />

          <Route
            path="users"
            element={
              <RoleGuard allowedRoles={['ADMIN', 'HR']}>
                <UsersPage />
              </RoleGuard>
            }
          />

          <Route
            path="admin/leave-policies"
            element={
              <RoleGuard allowedRoles={['ADMIN']}>
                <LeavePoliciesPage />
              </RoleGuard>
            }
          />

          <Route
            path="admin/bulk-upload"
            element={
              <RoleGuard allowedRoles={['ADMIN']}>
                <BulkUploadPage />
              </RoleGuard>
            }
          />

          <Route
            path="leave"
            element={
              <RoleGuard allowedRoles={['ADMIN', 'HR', 'EMPLOYEE']}>
                <LeavesPage />
              </RoleGuard>
            }
          />

          <Route path="leaves" element={<Navigate to="/leave" replace />} />

          <Route
            path="leave-ledger"
            element={
              <RoleGuard allowedRoles={['ADMIN', 'HR', 'EMPLOYEE']}>
                <LeaveLedgerPage />
              </RoleGuard>
            }
          />

          <Route
            path="profile"
            element={
              <RoleGuard allowedRoles={['SUPER_ADMIN', 'ADMIN', 'HR', 'EMPLOYEE']}>
                <ProfilePage />
              </RoleGuard>
            }
          />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundRedirect />} />
    </Routes>
  );
};

export default App;

import { Navigate, Route, Routes } from 'react-router-dom';

import { hasValidSession, useAuthStore } from './auth/authStore';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import RoleGuard from './components/RoleGuard';
import LeavesPage from './pages/LeavesPage';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';
import TenantPage from './pages/TenantPage';
import UsersPage from './pages/UsersPage';
import { getDefaultRouteForRole } from './utils/role';

const HomeRedirect = () => {
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const isAuthenticated = useAuthStore(hasValidSession);
  const role = useAuthStore((state) => state.role);

  if (!hasHydrated) {
    return null;
  }

  return <Navigate to={isAuthenticated ? getDefaultRouteForRole(role) : '/login'} replace />;
};

const NotFoundRedirect = () => {
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const isAuthenticated = useAuthStore(hasValidSession);
  const role = useAuthStore((state) => state.role);

  if (!hasHydrated) {
    return null;
  }

  return <Navigate to={isAuthenticated ? getDefaultRouteForRole(role) : '/login'} replace />;
};

const App = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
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
            path="users"
            element={
              <RoleGuard allowedRoles={['ADMIN', 'HR']}>
                <UsersPage />
              </RoleGuard>
            }
          />

          <Route
            path="leaves"
            element={
              <RoleGuard allowedRoles={['ADMIN', 'HR', 'EMPLOYEE']}>
                <LeavesPage />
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

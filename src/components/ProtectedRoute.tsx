import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { hasValidSession, useAuthStore } from '../auth/authStore';
import { getDefaultRouteForRole } from '../utils/role';

interface ProtectedRouteProps {
  children?: ReactNode;
}

const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const location = useLocation();
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const isAuthenticated = useAuthStore(hasValidSession);
  const role = useAuthStore((state) => state.role);
  const mustChangePassword = useAuthStore((state) => state.mustChangePassword);
  const isChangePasswordPath =
    location.pathname === '/change-password' || location.pathname === '/reset-password';

  if (!hasHydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Loading session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (mustChangePassword && !isChangePasswordPath) {
    return <Navigate to="/change-password" replace />;
  }

  if (!mustChangePassword && isChangePasswordPath) {
    return <Navigate to={getDefaultRouteForRole(role)} replace />;
  }

  if (children) {
    return <>{children}</>;
  }

  return <Outlet />;
};

export default ProtectedRoute;

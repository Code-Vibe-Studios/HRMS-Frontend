import type { ReactNode } from 'react';
import { Navigate, Outlet } from 'react-router-dom';

import { useAuthStore } from '../auth/authStore';
import type { Role } from '../types';
import { getDefaultRouteForRole } from '../utils/role';

interface RoleGuardProps {
  allowedRoles: Role[];
  children?: ReactNode;
}

const RoleGuard = ({ allowedRoles, children }: RoleGuardProps) => {
  const role = useAuthStore((state) => state.role);

  if (!role) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(role)) {
    return <Navigate to={getDefaultRouteForRole(role)} replace />;
  }

  if (children) {
    return <>{children}</>;
  }

  return <Outlet />;
};

export default RoleGuard;

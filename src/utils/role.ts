import type { Role } from '../types';

export const getDefaultRouteForRole = (role: Role | null | undefined) => {
  if (role === 'SUPER_ADMIN') {
    return '/super-admin/dashboard';
  }

  return '/dashboard';
};

export const isAllowedRole = (
  role: Role | null | undefined,
  allowedRoles: Role[],
) => {
  if (!role) {
    return false;
  }

  return allowedRoles.includes(role);
};

export const getManageableRoles = (
  role: Role | null,
): Exclude<Role, 'SUPER_ADMIN'>[] => {
  if (role === 'HR') {
    return ['EMPLOYEE'];
  }

  return ['ADMIN', 'HR', 'EMPLOYEE'];
};

export const canEditUserRole = (currentRole: Role | null) =>
  currentRole === 'ADMIN';

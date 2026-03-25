import type { Role } from '../types';
import { hasValidSession, useAuthStore } from './authStore';

export const useAuth = () =>
  useAuthStore((state) => ({
    token: state.token,
    userId: state.userId,
    role: state.role,
    tenantCode: state.tenantCode,
    databaseName: state.databaseName,
    email: state.email,
    fullName: state.fullName,
    designation: state.designation,
    mustChangePassword: state.mustChangePassword,
    hasHydrated: state.hasHydrated,
    isAuthenticated: hasValidSession(state),
    logout: state.clearAuth,
  }));

export const useHasRole = (allowedRoles: Role[]) =>
  useAuthStore((state) =>
    state.role ? allowedRoles.includes(state.role) : false,
  );

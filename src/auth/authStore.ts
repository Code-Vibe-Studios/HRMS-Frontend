import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { LoginResponse, Role } from '../types';
import { getTenantLogoUrl } from '../utils/assets';

const AUTH_STORAGE_KEY = 'hrms-auth';

const normalizeAuthRole = (value: string | Role | null | undefined): Role | null => {
  const role = value?.toString().trim().toUpperCase().replace(/^ROLE_/, '');

  if (role === 'SUPER_ADMIN' || role === 'ADMIN' || role === 'HR' || role === 'EMPLOYEE') {
    return role;
  }

  return null;
};

interface AuthStore {
  token: string | null;
  userId: string | null;
  role: Role | null;
  tenantCode: string | null;
  tenantLogoUrl: string | null;
  databaseName: string | null;
  email: string | null;
  fullName: string | null;
  designation: string | null;
  mustChangePassword: boolean;
  hasHydrated: boolean;
  setHasHydrated: (value: boolean) => void;
  setAuth: (auth: LoginResponse) => void;
  requirePasswordChange: () => void;
  setPasswordResetComplete: () => void;
  setProfileDetails: (payload: {
    email: string;
    fullName?: string | null;
    designation: string;
    role: Role;
    userId: string;
  }) => void;
  clearAuth: () => void;
}

const initialState = {
  token: null,
  userId: null,
  role: null,
  tenantCode: null,
  tenantLogoUrl: null,
  databaseName: null,
  email: null,
  fullName: null,
  designation: null,
  mustChangePassword: false,
  hasHydrated: false,
};

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      ...initialState,
      setHasHydrated: (value) => set({ hasHydrated: value }),
      setAuth: (auth) =>
        set({
          token: auth.token ?? auth.jwt ?? auth.accessToken ?? null,
          userId: auth.userId ?? auth.id ?? null,
          role: normalizeAuthRole(auth.role),
          tenantCode: auth.tenantCode ?? null,
          tenantLogoUrl: getTenantLogoUrl(auth),
          databaseName: auth.databaseName ?? null,
          mustChangePassword: Boolean(auth.mustChangePassword ?? auth.isFirstLogin),
          email: auth.email ?? null,
          fullName: auth.fullName ?? auth.name ?? null,
          designation: auth.designation ?? null,
        }),
      requirePasswordChange: () => set({ mustChangePassword: true }),
      setPasswordResetComplete: () => set({ mustChangePassword: false }),
      setProfileDetails: (payload) =>
        set({
          email: payload.email,
          fullName: payload.fullName ?? null,
          designation: payload.designation,
          role: payload.role,
          userId: payload.userId,
        }),
      clearAuth: () =>
        set({
          ...initialState,
          hasHydrated: true,
        }),
    }),
    {
      name: AUTH_STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        token: state.token,
        userId: state.userId,
        role: state.role,
        tenantCode: state.tenantCode,
        tenantLogoUrl: state.tenantLogoUrl,
        databaseName: state.databaseName,
        email: state.email,
        fullName: state.fullName,
        designation: state.designation,
        mustChangePassword: state.mustChangePassword,
      }),
      onRehydrateStorage: () => (state, error) => {
        if (error) {
          state?.clearAuth();
          return;
        }

        state?.setHasHydrated(true);
      },
    },
  ),
);

export const getAuthToken = () => useAuthStore.getState().token;

export const hasValidSession = (state: AuthStore) =>
  Boolean(state.token && state.userId && state.role);

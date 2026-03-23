import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { LoginResponse, Role } from '../types';

const AUTH_STORAGE_KEY = 'hrms-auth';

interface AuthStore {
  token: string | null;
  userId: string | null;
  role: Role | null;
  tenantCode: string | null;
  databaseName: string | null;
  email: string | null;
  designation: string | null;
  isFirstLogin: boolean;
  hasHydrated: boolean;
  setHasHydrated: (value: boolean) => void;
  setAuth: (auth: LoginResponse) => void;
  setFirstLoginComplete: () => void;
  setProfileDetails: (payload: {
    email: string;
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
  databaseName: null,
  email: null,
  designation: null,
  isFirstLogin: false,
  hasHydrated: false,
};

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      ...initialState,
      setHasHydrated: (value) => set({ hasHydrated: value }),
      setAuth: (auth) =>
        set({
          token: auth.token,
          userId: auth.userId,
          role: auth.role,
          tenantCode: auth.tenantCode ?? null,
          databaseName: auth.databaseName ?? null,
          isFirstLogin: Boolean(auth.isFirstLogin),
          email: auth.email ?? null,
          designation: auth.designation ?? null,
        }),
      setFirstLoginComplete: () => set({ isFirstLogin: false }),
      setProfileDetails: (payload) =>
        set({
          email: payload.email,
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
        databaseName: state.databaseName,
        email: state.email,
        designation: state.designation,
        isFirstLogin: state.isFirstLogin,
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

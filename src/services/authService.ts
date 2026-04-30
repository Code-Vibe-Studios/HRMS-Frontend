import api from '../api/axios';
import type { LoginPayload, LoginResponse, ResetPasswordPayload, Role } from '../types';
import { getTenantLogoUrl } from '../utils/assets';

const normalizeToken = (value?: string) => {
  const token = value?.trim();

  if (!token) {
    return null;
  }

  return token.replace(/^Bearer\s+/i, '').trim();
};

const normalizeRole = (value?: string) => {
  const role = value?.trim().toUpperCase();

  if (!role) {
    return null;
  }

  return role.replace(/^ROLE_/, '') as Role;
};

const normalizeLoginResponse = (data: LoginResponse): LoginResponse => {
  const token = normalizeToken(data.token ?? data.jwt ?? data.accessToken);
  const userId = data.userId ?? data.id;
  const role = normalizeRole(typeof data.role === 'string' ? data.role : undefined);
  const tenantLogoUrl = getTenantLogoUrl(data);

  if (!token || !userId || !role || !data.email) {
    throw new Error('Login response is missing required session fields.');
  }

  return {
    ...data,
    token,
    userId,
    email: data.email,
    role,
    tenantId: data.tenantId ?? null,
    databaseName: data.databaseName ?? null,
    isFirstLogin: Boolean(data.isFirstLogin),
    tenantLogoUrl,
  };
};

export const login = async (payload: LoginPayload) => {
  const { data } = await api.post<LoginResponse>('/auth/login', payload);
  return normalizeLoginResponse(data);
};

export const resetPassword = async (payload: ResetPasswordPayload) => {
  const { data } = await api.post('/auth/reset-password', payload);
  return data;
};

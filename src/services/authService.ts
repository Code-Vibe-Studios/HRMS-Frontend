import api from '../api/axios';
import type { LoginPayload, LoginResponse, ResetPasswordPayload } from '../types';

export const login = async (payload: LoginPayload) => {
  const { data } = await api.post<LoginResponse>('/auth/login', payload);
  return data;
};

export const resetPassword = async (payload: ResetPasswordPayload) => {
  const { data } = await api.post('/auth/reset-password', payload);
  return data;
};

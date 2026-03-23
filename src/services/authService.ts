import api from '../api/axios';
import type { LoginPayload, LoginResponse } from '../types';

export const login = async (payload: LoginPayload) => {
  const { data } = await api.post<LoginResponse>('/auth/login', payload);
  return data;
};

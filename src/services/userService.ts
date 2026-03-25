import api from '../api/axios';
import type {
  CreateUserPayload,
  HrUserOption,
  PasswordExpiryResponse,
  UpdateUserPayload,
  User,
} from '../types';

export const getUsers = async () => {
  const { data } = await api.get<User[]>('/users');
  return data;
};

export const getHrUsers = async () => {
  const { data } = await api.get<HrUserOption[]>('/users/hr');
  return data;
};

export const createUser = async (payload: CreateUserPayload) => {
  const { data } = await api.post<User>('/users', payload);
  return data;
};

export const updateUser = async (id: string, payload: UpdateUserPayload) => {
  const { data } = await api.put<User>(`/users/${id}`, payload);
  return data;
};

export const deleteUser = async (id: string) => {
  const { data } = await api.delete<{ message: string }>(`/users/${id}`);
  return data;
};

export const expireUserPassword = async (id: string) => {
  const { data } = await api.put<PasswordExpiryResponse>(`/users/${id}/expire-password`);
  return data;
};

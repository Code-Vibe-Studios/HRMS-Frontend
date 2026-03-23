import api from '../api/axios';
import type { CreateUserPayload, UpdateUserPayload, User } from '../types';

export const getUsers = async () => {
  const { data } = await api.get<User[]>('/users');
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

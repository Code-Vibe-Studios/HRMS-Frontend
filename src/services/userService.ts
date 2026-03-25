import api from '../api/axios';
import type {
  CreateUserPayload,
  HrUserOption,
  PasswordExpiryResponse,
  UpdateUserPayload,
  User,
  UserSearchResult,
} from '../types';

interface UserSearchApiResult {
  id?: string;
  userId?: string;
  email?: string | null;
  fullName?: string | null;
  name?: string | null;
  role?: UserSearchResult['role'];
  designation?: string | null;
}

export const getUsers = async () => {
  const { data } = await api.get<User[]>('/users');
  return data;
};

export const getHrUsers = async () => {
  const { data } = await api.get<HrUserOption[]>('/users/hr');
  return data;
};

export const searchUsers = async (query: string) => {
  const { data } = await api.get<UserSearchApiResult[]>('/users/search', {
    params: { q: query },
  });

  return data.reduce<UserSearchResult[]>((results, user) => {
    const id = user.id ?? user.userId;
    const email = user.email?.trim();

    if (!id || !email) {
      return results;
    }

    results.push({
      id,
      userId: user.userId ?? user.id,
      email,
      fullName: user.fullName ?? user.name ?? null,
      name: user.name ?? null,
      role: user.role,
      designation: user.designation ?? null,
    });

    return results;
  }, []);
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

import api from '../api/axios';
import type { ChangePasswordPayload, Profile, Role } from '../types';

interface ProfileApiResponse {
  id?: string;
  userId?: string;
  email?: string;
  fullName?: string | null;
  name?: string | null;
  role?: Role | string;
  designation?: string;
  joiningDate?: string | null;
  tenantId?: string;
  isFirstLogin?: boolean;
  createdAt?: string;
}

const normalizeProfileRole = (value: Role | string | null | undefined): Role | null => {
  const role = value?.toString().trim().toUpperCase().replace(/^ROLE_/, '');

  if (role === 'SUPER_ADMIN' || role === 'ADMIN' || role === 'HR' || role === 'EMPLOYEE') {
    return role;
  }

  return null;
};

export const getProfile = async () => {
  const { data } = await api.get<ProfileApiResponse>('/profile');
  const role = normalizeProfileRole(data.role);
  const userId = data.userId ?? data.id;

  if (!userId || !data.email || !role || !data.designation) {
    throw new Error('Profile response is missing required user fields.');
  }

  const profile: Profile = {
    userId,
    email: data.email,
    fullName: data.fullName ?? data.name ?? null,
    role,
    designation: data.designation,
    joiningDate: data.joiningDate ?? null,
    tenantId: data.tenantId,
    isFirstLogin: data.isFirstLogin,
    createdAt: data.createdAt,
  };

  return profile;
};

export const updateProfilePassword = async (payload: ChangePasswordPayload) => {
  const { data } = await api.post('/auth/change-password', payload);
  return data;
};

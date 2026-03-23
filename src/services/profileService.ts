import api from '../api/axios';
import type { ChangePasswordPayload } from '../types';

export const updateProfilePassword = async (payload: ChangePasswordPayload) => {
  const { data } = await api.put('/profile/password', payload);
  return data;
};

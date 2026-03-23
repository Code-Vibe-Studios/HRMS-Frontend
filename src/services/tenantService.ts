import api from '../api/axios';
import type { Tenant, TenantCreatePayload } from '../types';

export const createTenant = async (payload: TenantCreatePayload) => {
  const { data } = await api.post<Tenant>('/tenants', payload);
  return data;
};

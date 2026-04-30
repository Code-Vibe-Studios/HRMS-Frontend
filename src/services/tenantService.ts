import api from '../api/axios';
import type { Tenant, TenantCreatePayload } from '../types';

export const createTenant = async (payload: TenantCreatePayload) => {
  if (payload.logo) {
    const formData = new FormData();
    formData.append('name', payload.name);
    formData.append('tenantCode', payload.tenantCode);
    formData.append('adminEmail', payload.adminEmail);
    formData.append('adminPassword', payload.adminPassword);
    formData.append('adminDesignation', payload.adminDesignation);
    formData.append('logo', payload.logo);

    const { data } = await api.post<Tenant>('/tenants', formData);
    return data;
  }

  const { data } = await api.post<Tenant>('/tenants', payload);
  return data;
};

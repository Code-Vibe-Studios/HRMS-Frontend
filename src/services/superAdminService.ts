import api from '../api/axios';
import type {
  PaginatedResponse,
  SuperAdminStatsResponse,
  SuperAdminTenantAnalytics,
  TenantUserSummary,
} from '../types';

export interface TenantUsersResult {
  users: TenantUserSummary[];
  page: number;
  size: number;
  totalPages: number;
  totalElements: number;
}

export const getSuperAdminStats = async () => {
  const { data } = await api.get<SuperAdminStatsResponse>('/super-admin/stats');
  return data;
};

export const getSuperAdminTenants = async () => {
  const { data } = await api.get<SuperAdminTenantAnalytics[]>('/super-admin/tenants');
  return data;
};

export const getUsersByTenant = async ({
  tenantId,
  page = 0,
  size = 20,
}: {
  tenantId: string;
  page?: number;
  size?: number;
}): Promise<TenantUsersResult> => {
  const { data } = await api.get<
    PaginatedResponse<TenantUserSummary> | TenantUserSummary[]
  >(`/super-admin/tenants/${tenantId}/users`, {
    params: { page, size },
  });

  if (Array.isArray(data)) {
    return {
      users: data,
      page,
      size,
      totalPages: 1,
      totalElements: data.length,
    };
  }

  return {
    users: data.content ?? [],
    page: data.number ?? page,
    size: data.size ?? size,
    totalPages: data.totalPages ?? 1,
    totalElements: data.totalElements ?? (data.content?.length ?? 0),
  };
};

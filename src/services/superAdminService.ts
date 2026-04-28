import api from '../api/axios';
import type {
  PaginatedResponse,
  Role,
  SuperAdminStatsResponse,
  SuperAdminTenantAnalytics,
  Tenant,
  TenantStatus,
  TenantUserSummary,
  UserStatus,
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
  size = 10,
  search,
  role,
  status,
}: {
  tenantId: string;
  page?: number;
  size?: number;
  search?: string;
  role?: Role | 'ALL';
  status?: UserStatus | 'ALL';
}): Promise<TenantUsersResult> => {
  const trimmedSearch = search?.trim();
  const { data } = await api.get<PaginatedResponse<TenantUserSummary>>(
    `/super-admin/tenants/${tenantId}/users`,
    {
      params: {
        page,
        size,
        search: trimmedSearch || undefined,
        role: role && role !== 'ALL' ? role : undefined,
        status: status && status !== 'ALL' ? status : undefined,
      },
    },
  );

  return {
    users: data.content ?? [],
    page: data.currentPage ?? data.number ?? data.page ?? page,
    size: data.size ?? size,
    totalPages: data.totalPages ?? 1,
    totalElements: data.totalElements ?? (data.content?.length ?? 0),
  };
};

export const updateTenantStatus = async ({
  tenantId,
  status,
}: {
  tenantId: string;
  status: TenantStatus;
}) => {
  if (status === 'ACTIVE') {
    const { data } = await api.patch<Tenant>(
      `/super-admin/tenants/${tenantId}/activate`,
    );
    return data;
  }

  if (status === 'INACTIVE') {
    const { data } = await api.patch<Tenant>(
      `/super-admin/tenants/${tenantId}/deactivate`,
    );
    return data;
  }

  const { data } = await api.delete<Tenant>(`/super-admin/tenants/${tenantId}`);
  return data;
};

export const updateTenantUserStatus = async ({
  tenantId,
  userId,
  status,
}: {
  tenantId: string;
  userId: string;
  status: UserStatus;
}) => {
  const { data } = await api.patch<TenantUserSummary>(
    `/super-admin/tenants/${tenantId}/users/${userId}/status`,
    { status },
  );
  return data;
};

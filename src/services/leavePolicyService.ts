import api from '../api/axios';
import type {
  CreateLeavePolicyPayload,
  LeavePolicy,
  UpdateLeavePolicyPayload,
} from '../types';

export const getLeavePolicies = async () => {
  const { data } = await api.get<LeavePolicy[]>('/leave-policies');
  return data;
};

export const createLeavePolicy = async (payload: CreateLeavePolicyPayload) => {
  const { data } = await api.post<LeavePolicy>('/leave-policies', payload);
  return data;
};

export const updateLeavePolicy = async (
  id: string,
  payload: UpdateLeavePolicyPayload,
) => {
  const { data } = await api.put<LeavePolicy>(`/leave-policies/${id}`, payload);
  return data;
};

export const getLeavePoliciesQueryKey = (scope: {
  tenantCode?: string | null;
  databaseName?: string | null;
}) =>
  ['leave-policies', scope.tenantCode ?? 'no-tenant', scope.databaseName ?? 'no-db'] as const;

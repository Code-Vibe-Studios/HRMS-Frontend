import api from '../api/axios';
import type {
  ApplyLeavePayload,
  CreateLeaveTypePayload,
  LeaveBalance,
  LeaveRequest,
  LeaveType,
  UpdateLeaveTypePayload,
  UpdateLeaveStatusPayload,
} from '../types';

export const getLeaves = async () => {
  const { data } = await api.get<LeaveRequest[]>('/leaves');
  return data;
};

export const applyLeave = async (payload: ApplyLeavePayload) => {
  const { data } = await api.post<LeaveRequest>('/leaves', {
    fromDate: payload.fromDate,
    toDate: payload.toDate,
    leaveTypeId: payload.leaveTypeId,
    assignedToUserId: payload.assignedToUserId,
  });
  return data;
};

export const getLeaveTypes = async () => {
  const { data } = await api.get<LeaveType[]>('/leave-types');
  return data;
};

export const createLeaveType = async (payload: CreateLeaveTypePayload) => {
  const { data } = await api.post<LeaveType>('/leave-types', payload);
  return data;
};

// Assumes the backend exposes a standard update endpoint for admin leave type edits.
export const updateLeaveType = async (
  id: string,
  payload: UpdateLeaveTypePayload,
) => {
  const { data } = await api.put<LeaveType>(`/leave-types/${id}`, payload);
  return data;
};

export const getLeaveBalance = async () => {
  const { data } = await api.get<LeaveBalance[]>('/leave-balance/me');
  return data;
};

export const recalculateLeaveBalances = async () => {
  const { data } = await api.post<{ message: string }>('/admin/recalculate-leave-balances');
  return data;
};

export const fixLeaveBalances = async () => {
  const { data } = await api.post<{ message: string }>('/admin/fix-leave-balances');
  return data;
};

export const updateLeaveStatus = async (
  id: string,
  payload: UpdateLeaveStatusPayload,
) => {
  const { data } = await api.put<LeaveRequest>(`/leaves/${id}/status`, payload);
  return data;
};

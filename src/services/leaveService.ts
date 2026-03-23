import api from '../api/axios';
import type {
  ApplyLeavePayload,
  LeaveRequest,
  UpdateLeaveStatusPayload,
} from '../types';

export const getLeaves = async () => {
  const { data } = await api.get<LeaveRequest[]>('/leaves');
  return data;
};

export const applyLeave = async (payload: ApplyLeavePayload) => {
  const { data } = await api.post<LeaveRequest>('/leaves', payload);
  return data;
};

export const updateLeaveStatus = async (
  id: string,
  payload: UpdateLeaveStatusPayload,
) => {
  const { data } = await api.put<LeaveRequest>(`/leaves/${id}/status`, payload);
  return data;
};

import api from '../api/axios';
import { normalizeAttendanceRecord } from './attendanceService';
import type { DashboardResponse } from '../types';

export const getDashboard = async () => {
  const { data } = await api.get<DashboardResponse>('/dashboard');
  const legacyData = data as DashboardResponse & {
    admin?: {
      totalEmployees?: number;
      todayAttendanceCount?: number;
      attendanceCount?: number;
      pendingLeaves?: number;
    };
    hr?: {
      teamAttendance?: number;
      pendingApprovals?: number;
      approvals?: number;
    };
    employee?: {
      leaveBalanceSummary?: DashboardResponse['leaveBalanceSummary'];
      leaveBalance?: DashboardResponse['leaveBalance'];
      recentAttendance?: DashboardResponse['recentAttendance'];
    };
    employeeCount?: number;
    totalEmployeeCount?: number;
  };
  const normalizedRecentAttendance = (
    data.recentAttendance ??
    legacyData.employee?.recentAttendance ??
    []
  ).flatMap((record) => {
    const normalizedRecord = normalizeAttendanceRecord(record);
    return normalizedRecord ? [normalizedRecord] : [];
  });

  return {
    ...data,
    totalEmployees:
      data.totalEmployees ??
      legacyData.admin?.totalEmployees ??
      legacyData.employeeCount ??
      legacyData.totalEmployeeCount,
    todayAttendanceCount:
      data.todayAttendanceCount ??
      legacyData.admin?.todayAttendanceCount ??
      data.attendanceCount ??
      legacyData.admin?.attendanceCount,
    pendingLeaves: data.pendingLeaves ?? legacyData.admin?.pendingLeaves,
    teamAttendance: data.teamAttendance ?? legacyData.hr?.teamAttendance,
    pendingApprovals:
      data.pendingApprovals ??
      legacyData.hr?.pendingApprovals ??
      data.approvals ??
      legacyData.hr?.approvals,
    leaveBalanceSummary:
      data.leaveBalanceSummary ??
      legacyData.employee?.leaveBalanceSummary ??
      data.leaveBalance ??
      legacyData.employee?.leaveBalance,
    recentAttendance: normalizedRecentAttendance,
  };
};

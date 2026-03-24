export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'HR' | 'EMPLOYEE';

export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type AttendanceDayStatus =
  | 'NOT_CLOCKED_IN'
  | 'CLOCKED_IN'
  | 'COMPLETED'
  | 'HALF_DAY'
  | 'ABSENT'
  | 'PRESENT';

export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
}

export interface LoginPayload {
  email: string;
  password: string;
  tenantCode?: string;
}

export interface LoginResponse {
  token: string;
  userId: string;
  email: string;
  role: Role;
  tenantId: string | null;
  databaseName: string | null;
  isFirstLogin: boolean;
  mustChangePassword?: boolean;
  designation?: string | null;
  tenantCode?: string | null;
}

export interface TenantCreatePayload {
  name: string;
  tenantCode: string;
  adminEmail: string;
  adminPassword: string;
  adminDesignation: string;
}

export interface Tenant {
  id: string;
  name: string;
  tenantCode?: string;
  adminUserId?: string;
  adminEmail?: string;
  databaseName?: string;
  createdAt?: string;
}

export interface User {
  id: string;
  email: string;
  name?: string | null;
  tenantId?: string;
  role: Role;
  designation: string;
  joiningDate?: string | null;
  isFirstLogin?: boolean;
  createdAt?: string;
}

export interface HrUserOption {
  id: string;
  name?: string | null;
  email: string;
}

export interface CreateUserPayload {
  email: string;
  password: string;
  role: Exclude<Role, 'SUPER_ADMIN'>;
  designation: string;
  joiningDate?: string;
}

export interface UpdateUserPayload {
  role: Exclude<Role, 'SUPER_ADMIN'>;
  designation: string;
}

export interface LeaveType {
  id: string;
  name: string;
  annualLimit: number;
  isActive: boolean;
}

export interface CreateLeaveTypePayload {
  name: string;
  annualLimit: number;
  isActive: boolean;
}

export interface UpdateLeaveTypePayload {
  name?: string;
  annualLimit?: number;
  isActive?: boolean;
}

export interface LeaveRequest {
  id: string;
  userId: string;
  fromDate: string;
  toDate: string;
  status: LeaveStatus;
  assignedToUserId: string;
  leaveTypeId?: string | null;
  leaveTypeName?: string | null;
}

export interface ApplyLeavePayload {
  fromDate: string;
  toDate: string;
  assignedToUserId: string;
  leaveTypeId: string;
}

export interface UpdateLeaveStatusPayload {
  status: Exclude<LeaveStatus, 'PENDING'>;
}

export interface Profile {
  userId: string;
  email: string;
  role: Role;
  designation: string;
}

export interface ChangePasswordPayload {
  oldPassword: string;
  newPassword: string;
}

export interface ResetPasswordPayload {
  newPassword: string;
}

export interface PasswordExpiryResponse {
  message?: string;
  password?: string | null;
  temporaryPassword?: string | null;
  resetPassword?: string | null;
}

export interface LeaveBalance {
  leaveTypeId?: string | null;
  leaveType?: string;
  leaveTypeName?: string;
  total: number;
  used: number;
  remaining: number;
}

export interface AttendanceRecord {
  id?: string;
  userId: string;
  date: string;
  clockIn: string | null;
  clockOut: string | null;
  status: AttendanceDayStatus | string;
  workedHours?: number | null;
}

export interface AttendanceFilters {
  date?: string;
  userId?: string;
}

export interface MyAttendanceFilters {
  fromDate?: string;
  toDate?: string;
}

export interface AttendanceReportFilters {
  from?: string;
  to?: string;
}

export interface AttendanceReportSummary {
  present: number;
  halfDay: number;
  absent: number;
}

export interface DashboardLeaveBalanceSummary {
  leaveTypeId?: string | null;
  leaveType?: string;
  leaveTypeName?: string;
  total: number;
  used: number;
  remaining: number;
}

export interface DashboardLeaveSummaryTotals {
  total: number;
  used: number;
  remaining: number;
}

export interface DashboardResponse {
  role?: Role;
  totalEmployees?: number;
  todayAttendanceCount?: number;
  attendanceCount?: number;
  pendingLeaves?: number;
  teamAttendance?: number;
  pendingApprovals?: number;
  approvals?: number;
  leaveBalanceSummary?: DashboardLeaveBalanceSummary[] | DashboardLeaveSummaryTotals;
  leaveBalance?: DashboardLeaveBalanceSummary[] | DashboardLeaveSummaryTotals;
  recentAttendance?: AttendanceRecord[];
}

export interface SuperAdminStatsResponse {
  totalTenants: number;
  totalUsers: number;
  avgUsersPerTenant: number;
}

export interface SuperAdminTenantAnalytics {
  tenantId: string;
  tenantName: string;
  tenantCode: string;
  totalUsers: number;
  adminCount: number;
  hrCount: number;
  employeeCount: number;
}

export interface TenantUserSummary {
  id?: string;
  userId?: string;
  email: string;
  role: Role;
  designation: string;
  tenantId?: string;
  joiningDate?: string | null;
  createdAt?: string;
}

export interface PaginatedResponse<T> {
  content: T[];
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

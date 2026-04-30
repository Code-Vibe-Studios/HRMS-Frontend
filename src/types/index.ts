export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'HR' | 'EMPLOYEE';

export type TenantStatus = 'ACTIVE' | 'INACTIVE' | 'DELETED';

export type UserStatus = 'ACTIVE' | 'INACTIVE';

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

export interface DownloadableFile {
  blob: Blob;
  fileName: string;
}

export type ImportBatchStatus =
  | 'VALIDATING'
  | 'PROCESSING_USERS'
  | 'PROCESSING_ATTENDANCE'
  | 'PROCESSING_LEAVE_LEDGER'
  | 'RECONCILING'
  | 'COMPLETED'
  | 'FAILED';

export interface ImportBatchErrorResponse {
  stage: ImportBatchStatus;
  rowNumber: number;
  message: string;
}

export interface ImportBatchStatusResponse {
  batchId: string;
  fileName: string;
  status: ImportBatchStatus;
  uploadedAt: string | null;
  completedAt: string | null;
  totalRows: number;
  uniqueUserCount: number;
  createdUserCount: number;
  reusedUserCount: number;
  attendanceRecordCount: number;
  leaveLedgerRecordCount: number;
  errorCount: number;
  failureMessage: string | null;
  errors: ImportBatchErrorResponse[];
}

export interface LoginPayload {
  email: string;
  password: string;
  tenantCode?: string;
}

export interface LoginResponse {
  token?: string;
  jwt?: string;
  accessToken?: string;
  userId?: string;
  id?: string;
  email?: string;
  fullName?: string | null;
  name?: string | null;
  role?: Role | string;
  tenantId?: string | null;
  databaseName?: string | null;
  isFirstLogin?: boolean;
  mustChangePassword?: boolean;
  designation?: string | null;
  tenantCode?: string | null;
  tenantLogoUrl?: string | null;
  logoUrl?: string | null;
  companyLogoUrl?: string | null;
}

export interface TenantCreatePayload {
  name: string;
  tenantCode: string;
  adminEmail: string;
  adminPassword: string;
  adminDesignation: string;
  logo?: File | null;
}

export interface Tenant {
  id: string;
  name: string;
  tenantCode?: string;
  status?: TenantStatus;
  logoUrl?: string | null;
  tenantLogoUrl?: string | null;
  companyLogoUrl?: string | null;
  adminUserId?: string;
  adminEmail?: string;
  databaseName?: string;
  createdAt?: string;
  updatedAt?: string | null;
  deactivatedAt?: string | null;
  deletedAt?: string | null;
}

export interface User {
  id: string;
  email: string;
  fullName?: string | null;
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
  fullName?: string | null;
  name?: string | null;
  email: string;
}

export interface CreateUserPayload {
  fullName: string;
  email: string;
  password?: string;
  role: Exclude<Role, 'SUPER_ADMIN'>;
  designation: string;
  joiningDate?: string;
}

export interface UpdateUserPayload {
  fullName?: string;
  role?: Exclude<Role, 'SUPER_ADMIN'>;
  designation?: string;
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

export type AccrualType = 'MONTHLY' | 'YEARLY';

export interface LeavePolicy {
  id: string;
  tenantId?: string;
  leaveTypeId: string;
  leaveTypeName?: string;
  accrualType: AccrualType;
  accrualRate: number;
  maxCarryForward: number;
  allowNegative: boolean;
  probationMonths: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateLeavePolicyPayload {
  leaveTypeId: string;
  accrualType: AccrualType;
  accrualRate: number;
  maxCarryForward: number;
  allowNegative: boolean;
  probationMonths: number;
}

export interface UpdateLeavePolicyPayload {
  leaveTypeId?: string;
  accrualType?: AccrualType;
  accrualRate?: number;
  maxCarryForward?: number;
  allowNegative?: boolean;
  probationMonths?: number;
}

export interface LeaveRequest {
  id: string;
  userId: string;
  userFullName?: string | null;
  fromDate: string;
  toDate: string;
  daysRequested?: number;
  lop?: boolean;
  status: LeaveStatus;
  assignedToUserId: string;
  assignedToFullName?: string | null;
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
  fullName?: string | null;
  role: Role;
  designation: string;
  joiningDate?: string | null;
  tenantId?: string;
  isFirstLogin?: boolean;
  createdAt?: string;
}

export type LeaveLedgerReason =
  | 'ACCRUAL'
  | 'APPLIED'
  | 'CANCELLED'
  | 'POLICY_ADJUSTMENT';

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
  fromDate: string;
  toDate: string;
  userId?: string;
}

export interface AttendanceExportFilters {
  fromDate: string;
  toDate: string;
  userId?: string;
}

export interface AttendanceReportSummary {
  month?: string | null;
  fromDate?: string | null;
  toDate?: string | null;
  present: number;
  halfDay: number;
  absent: number;
  total: number;
  effectivePresent: number;
  userFullName?: string | null;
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
  status: TenantStatus;
  logoUrl?: string | null;
  tenantLogoUrl?: string | null;
  companyLogoUrl?: string | null;
  totalUsers: number;
  adminCount: number;
  hrCount: number;
  employeeCount: number;
}

export interface TenantUserSummary {
  id?: string;
  employeeId?: string;
  userId?: string;
  email: string;
  fullName?: string | null;
  name?: string | null;
  role: Role;
  status: UserStatus;
  designation: string;
  tenantId?: string;
  joiningDate?: string | null;
  isFirstLogin?: boolean;
  createdAt?: string;
}

export interface ResetTenantUserPasswordResponse {
  message: string;
  temporaryPassword: string;
  user: TenantUserSummary;
}

export interface UserSearchResult {
  id: string;
  userId?: string;
  email: string;
  fullName?: string | null;
  name?: string | null;
  role?: Role;
  designation?: string | null;
}

export interface LeaveLedgerEntry {
  id?: string;
  month?: string | null;
  date: string;
  userId?: string;
  userFullName?: string | null;
  fullName?: string | null;
  employeeName?: string | null;
  name?: string | null;
  email?: string | null;
  leaveType?: string | null;
  leaveTypeName?: string | null;
  change: number;
  reason?: LeaveLedgerReason | string | null;
  description?: string | null;
}

export interface LeaveLedgerFilters {
  month: string;
  userId?: string;
  page?: number;
  size?: number;
}

export interface PaginatedResponse<T> {
  content: T[];
  page?: number;
  number?: number;
  currentPage?: number;
  size?: number;
  totalElements: number;
  totalPages: number;
  pageable?: {
    pageNumber?: number;
    pageSize?: number;
  };
  first?: boolean;
  last?: boolean;
  numberOfElements?: number;
  empty?: boolean;
}

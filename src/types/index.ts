export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'HR' | 'EMPLOYEE';

export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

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
  tenantId?: string;
  role: Role;
  designation: string;
  isFirstLogin?: boolean;
  createdAt?: string;
}

export interface CreateUserPayload {
  email: string;
  password: string;
  role: Exclude<Role, 'SUPER_ADMIN'>;
  designation: string;
}

export interface UpdateUserPayload {
  role: Exclude<Role, 'SUPER_ADMIN'>;
  designation: string;
}

export interface LeaveRequest {
  id: string;
  userId: string;
  fromDate: string;
  toDate: string;
  status: LeaveStatus;
  assignedToUserId: string;
}

export interface ApplyLeavePayload {
  fromDate: string;
  toDate: string;
  assignedToUserId: string;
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

import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';

import Modal from '../components/Modal';
import Table from '../components/Table';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import {
  getTenantUserProfile,
  getSuperAdminTenants,
  getUsersByTenant,
  resetTenantUserPassword,
  updateTenantUserStatus,
} from '../services/superAdminService';
import type { Role, SuperAdminTenantAnalytics, TenantUserSummary, UserStatus } from '../types';
import { getErrorMessage } from '../utils/error';
import { getUserPrimaryLabel } from '../utils/user';

const roleFilters: Array<Role | 'ALL'> = ['ALL', 'ADMIN', 'HR', 'EMPLOYEE'];
const statusFilters: Array<UserStatus | 'ALL'> = ['ALL', 'ACTIVE', 'INACTIVE'];
const pageSizes = [10, 25, 50];

const userStatusLabel: Record<UserStatus, string> = {
  ACTIVE: '🟢 ACTIVE',
  INACTIVE: '🟡 INACTIVE',
};

const userStatusClass: Record<UserStatus, string> = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
  INACTIVE: 'bg-amber-50 text-amber-800 ring-amber-100',
};

const tableSkeletonRows = ['row-1', 'row-2', 'row-3', 'row-4', 'row-5'];

const normalizeUserStatus = (status?: UserStatus | string | null): UserStatus => {
  if (status === 'INACTIVE') {
    return status;
  }

  return 'ACTIVE';
};

const readPage = (value: string | null) => {
  const parsed = Number(value ?? '0');
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : 0;
};

const readPageSize = (value: string | null) => {
  const parsed = Number(value ?? '10');
  return pageSizes.includes(parsed) ? parsed : 10;
};

const readRoleFilter = (value: string | null): Role | 'ALL' =>
  roleFilters.includes(value as Role | 'ALL') ? (value as Role | 'ALL') : 'ALL';

const readStatusFilter = (value: string | null): UserStatus | 'ALL' =>
  statusFilters.includes(value as UserStatus | 'ALL')
    ? (value as UserStatus | 'ALL')
    : 'ALL';

const getUserIdentifier = (user: TenantUserSummary | null | undefined) =>
  user?.employeeId ?? user?.userId ?? user?.id ?? user?.email ?? '';

const TenantUsersSkeleton = () => (
  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="grid gap-3 md:grid-cols-6">
      <div className="h-10 animate-pulse rounded-lg bg-slate-200 md:col-span-2" />
      <div className="h-10 animate-pulse rounded-lg bg-slate-200" />
      <div className="h-10 animate-pulse rounded-lg bg-slate-200" />
      <div className="h-10 animate-pulse rounded-lg bg-slate-200" />
      <div className="h-10 animate-pulse rounded-lg bg-slate-200" />
    </div>
    <div className="mt-6 space-y-4">
      {tableSkeletonRows.map((row) => (
        <div key={row} className="grid grid-cols-6 gap-4">
          <div className="h-4 animate-pulse rounded bg-slate-200" />
          <div className="h-4 animate-pulse rounded bg-slate-200" />
          <div className="h-4 animate-pulse rounded bg-slate-200" />
          <div className="h-4 animate-pulse rounded bg-slate-200" />
          <div className="h-4 animate-pulse rounded bg-slate-200" />
          <div className="h-4 animate-pulse rounded bg-slate-200" />
        </div>
      ))}
    </div>
  </div>
);

const TenantUsersPage = () => {
  const { tenantId = '' } = useParams();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const routedTenant = (location.state as { tenant?: SuperAdminTenantAnalytics } | null)
    ?.tenant;

  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const debouncedSearch = useDebouncedValue(search, 300);

  const page = readPage(searchParams.get('page'));
  const pageSize = readPageSize(searchParams.get('size'));
  const roleFilter = readRoleFilter(searchParams.get('role'));
  const statusFilter = readStatusFilter(searchParams.get('status'));
  const selectedProfileId = searchParams.get('profile');
  const [activationPassword, setActivationPassword] = useState<{
    label: string;
    email?: string | null;
    temporaryPassword: string;
    message: string;
  } | null>(null);

  const updateParams = (updates: Record<string, string | number | null>) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);

      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === '') {
          next.delete(key);
          return;
        }

        next.set(key, String(value));
      });

      return next;
    });
  };

  useEffect(() => {
    const currentSearch = searchParams.get('search') ?? '';
    const nextSearch = debouncedSearch.trim();

    if (currentSearch === nextSearch) {
      return;
    }

    updateParams({
      search: nextSearch || null,
      page: 0,
      profile: null,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const tenantsQuery = useQuery({
    queryKey: ['super-admin', 'tenants'],
    queryFn: getSuperAdminTenants,
  });

  const tenantUsersQuery = useQuery({
    queryKey: [
      'super-admin',
      'tenant-users',
      tenantId,
      page,
      pageSize,
      debouncedSearch,
      roleFilter,
      statusFilter,
    ],
    queryFn: () =>
      getUsersByTenant({
        tenantId,
        page,
        size: pageSize,
        search: debouncedSearch,
        role: roleFilter,
        status: statusFilter,
      }),
    enabled: Boolean(tenantId),
  });

  const tenantUserProfileQuery = useQuery({
    queryKey: ['super-admin', 'tenant-user-profile', tenantId, selectedProfileId],
    queryFn: () =>
      getTenantUserProfile({
        tenantId,
        userId: selectedProfileId ?? '',
      }),
    enabled: Boolean(tenantId && selectedProfileId),
  });

  const deactivateUserMutation = useMutation({
    mutationFn: (user: TenantUserSummary) => {
      const userId = getUserIdentifier(user);

      if (!userId) {
        throw new Error('Unable to identify selected user.');
      }

      return updateTenantUserStatus({
        tenantId,
        userId,
        status: 'INACTIVE',
      });
    },
    onSuccess: () => {
      toast.success('User deactivated.');
      queryClient.invalidateQueries({
        queryKey: ['super-admin', 'tenant-users', tenantId],
      });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const activateUserMutation = useMutation({
    mutationFn: async (user: TenantUserSummary) => {
      const userId = getUserIdentifier(user);

      if (!userId) {
        throw new Error('Unable to identify selected user.');
      }

      await updateTenantUserStatus({
        tenantId,
        userId,
        status: 'ACTIVE',
      });

      return resetTenantUserPassword({
        tenantId,
        userId,
      });
    },
    onSuccess: (data) => {
      const activatedUser = data.user;
      toast.success(data.message || 'User activated. Temporary password generated.');
      setActivationPassword({
        label: getUserPrimaryLabel(activatedUser),
        email: activatedUser.email,
        temporaryPassword: data.temporaryPassword,
        message: data.message,
      });
      queryClient.invalidateQueries({
        queryKey: ['super-admin', 'tenant-users', tenantId],
      });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  useEffect(() => {
    if (tenantsQuery.error) {
      toast.error(getErrorMessage(tenantsQuery.error));
    }
  }, [tenantsQuery.error]);

  useEffect(() => {
    if (tenantUsersQuery.error) {
      toast.error(getErrorMessage(tenantUsersQuery.error));
    }
  }, [tenantUsersQuery.error]);

  useEffect(() => {
    if (tenantUserProfileQuery.error) {
      toast.error(getErrorMessage(tenantUserProfileQuery.error));
    }
  }, [tenantUserProfileQuery.error]);

  const tenant = useMemo(
    () =>
      tenantsQuery.data?.find((candidate) => candidate.tenantId === tenantId) ??
      routedTenant,
    [routedTenant, tenantId, tenantsQuery.data],
  );
  const users = tenantUsersQuery.data?.users ?? [];
  const totalPages = tenantUsersQuery.data?.totalPages ?? 1;
  const currentPage = tenantUsersQuery.data?.page ?? page;
  const totalUsers = tenant?.totalUsers ?? tenantUsersQuery.data?.totalElements ?? 0;
  const canPrev = currentPage > 0;
  const canNext = currentPage + 1 < totalPages;
  const selectedProfileUser = users.find(
    (user) => selectedProfileId && getUserIdentifier(user) === selectedProfileId,
  );
  const profileUser = tenantUserProfileQuery.data ?? selectedProfileUser;

  const handleUserStatusAction = (user: TenantUserSummary) => {
    const userId = getUserIdentifier(user);
    const status = normalizeUserStatus(user.status);

    if (!userId) {
      return;
    }

    if (status === 'ACTIVE') {
      deactivateUserMutation.mutate(user);
      return;
    }

    activateUserMutation.mutate(user);
  };

  const copyTemporaryPassword = async () => {
    if (!activationPassword?.temporaryPassword) {
      return;
    }

    try {
      await navigator.clipboard.writeText(activationPassword.temporaryPassword);
      toast.success('Temporary password copied.');
    } catch {
      toast.error('Unable to copy temporary password.');
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            to="/super-admin/dashboard"
            className="text-sm font-semibold text-teal-700 hover:text-teal-800 hover:underline"
          >
            Back to dashboard
          </Link>
          <h2 className="mt-2 text-2xl font-bold text-slate-900">
            {tenant?.tenantName ?? 'Tenant Users'}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {tenant?.tenantCode ? `${tenant.tenantCode} | ` : null}
            Total Users: <span className="font-semibold text-slate-900">{totalUsers}</span>
          </p>
        </div>
      </div>

      {tenantUsersQuery.isLoading ? (
        <TenantUsersSkeleton />
      ) : (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="grid gap-3 md:grid-cols-6">
            <div className="md:col-span-2">
              <label
                className="mb-1 block text-sm font-medium text-slate-700"
                htmlFor="tenant-user-search"
              >
                Search
              </label>
              <input
                id="tenant-user-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Name or email"
                type="search"
              />
            </div>

            <div>
              <label
                className="mb-1 block text-sm font-medium text-slate-700"
                htmlFor="tenant-user-role"
              >
                Role
              </label>
              <select
                id="tenant-user-role"
                value={roleFilter}
                onChange={(event) =>
                  updateParams({
                    role: event.target.value === 'ALL' ? null : event.target.value,
                    page: 0,
                    profile: null,
                  })
                }
              >
                {roleFilters.map((filter) => (
                  <option key={filter} value={filter}>
                    {filter}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                className="mb-1 block text-sm font-medium text-slate-700"
                htmlFor="tenant-user-status"
              >
                Status
              </label>
              <select
                id="tenant-user-status"
                value={statusFilter}
                onChange={(event) =>
                  updateParams({
                    status: event.target.value === 'ALL' ? null : event.target.value,
                    page: 0,
                    profile: null,
                  })
                }
              >
                {statusFilters.map((filter) => (
                  <option key={filter} value={filter}>
                    {filter}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                className="mb-1 block text-sm font-medium text-slate-700"
                htmlFor="tenant-user-page-size"
              >
                Page Size
              </label>
              <select
                id="tenant-user-page-size"
                value={pageSize}
                onChange={(event) =>
                  updateParams({
                    size: event.target.value,
                    page: 0,
                    profile: null,
                  })
                }
              >
                {pageSizes.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Table
            data={users}
            rowKey={(user) => getUserIdentifier(user)}
            emptyMessage="No users found for these filters."
            columns={[
              {
                key: 'name',
                header: 'Name',
                render: (user) => (
                  <p className="font-medium text-slate-900">{getUserPrimaryLabel(user)}</p>
                ),
              },
              {
                key: 'email',
                header: 'Email',
                render: (user) => user.email,
              },
              {
                key: 'role',
                header: 'Role',
                render: (user) => (
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                    {user.role}
                  </span>
                ),
              },
              {
                key: 'status',
                header: 'Status',
                render: (user) => {
                  const status = normalizeUserStatus(user.status);

                  return (
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${userStatusClass[status]}`}
                    >
                      {userStatusLabel[status]}
                    </span>
                  );
                },
              },
              {
                key: 'employeeId',
                header: 'Employee ID',
                render: (user) => getUserIdentifier(user),
              },
              {
                key: 'actions',
                header: 'Actions',
                render: (user) => {
                  const status = normalizeUserStatus(user.status);
                  const userId = getUserIdentifier(user);
                  const isUpdating =
                    (deactivateUserMutation.isPending &&
                      getUserIdentifier(deactivateUserMutation.variables) === userId) ||
                    (activateUserMutation.isPending &&
                      getUserIdentifier(activateUserMutation.variables) === userId);

                  return (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleUserStatusAction(user)}
                        disabled={isUpdating}
                        className={
                          status === 'ACTIVE'
                            ? 'rounded-lg bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-70'
                            : 'rounded-lg bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-200 disabled:cursor-not-allowed disabled:opacity-70'
                        }
                      >
                        {isUpdating
                          ? status === 'ACTIVE'
                            ? 'Deactivating...'
                            : 'Activating...'
                          : status === 'ACTIVE'
                            ? 'Deactivate'
                            : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateParams({ profile: userId })}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        View Profile
                      </button>
                    </div>
                  );
                },
              },
            ]}
          />

          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              Page {currentPage + 1} of {Math.max(totalPages, 1)} |{' '}
              {tenantUsersQuery.data?.totalElements ?? 0} matching user(s)
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => updateParams({ page: Math.max(0, currentPage - 1) })}
                disabled={!canPrev || tenantUsersQuery.isFetching}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => updateParams({ page: currentPage + 1 })}
                disabled={!canNext || tenantUsersQuery.isFetching}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      <Modal
        title="User Profile"
        isOpen={Boolean(selectedProfileId)}
        onClose={() => updateParams({ profile: null })}
      >
        {tenantUserProfileQuery.isLoading && !profileUser ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {['profile-1', 'profile-2', 'profile-3', 'profile-4', 'profile-5', 'profile-6'].map(
              (item) => (
                <div key={item}>
                  <div className="h-3 w-20 animate-pulse rounded bg-slate-200" />
                  <div className="mt-2 h-4 w-36 animate-pulse rounded bg-slate-200" />
                </div>
              ),
            )}
          </div>
        ) : null}

        {tenantUserProfileQuery.error && !profileUser ? (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            Unable to load this user profile.
          </p>
        ) : null}

        {profileUser ? (
          <div className="space-y-4">
            <div>
              <p className="text-base font-semibold text-slate-900">
                {getUserPrimaryLabel(profileUser)}
              </p>
              <p className="mt-1 text-sm text-slate-500">{profileUser.email}</p>
            </div>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">Role</dt>
                <dd className="font-medium text-slate-900">{profileUser.role}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Status</dt>
                <dd className="font-medium text-slate-900">
                  {normalizeUserStatus(profileUser.status)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Employee ID</dt>
                <dd className="font-medium text-slate-900">
                  {getUserIdentifier(profileUser)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Designation</dt>
                <dd className="font-medium text-slate-900">
                  {profileUser.designation || '-'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Joining Date</dt>
                <dd className="font-medium text-slate-900">
                  {profileUser.joiningDate || '-'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">First Login</dt>
                <dd className="font-medium text-slate-900">
                  {profileUser.isFirstLogin ? 'Yes' : 'No'}
                </dd>
              </div>
            </dl>
          </div>
        ) : null}
      </Modal>

      <Modal
        title="Temporary Password"
        isOpen={Boolean(activationPassword)}
        onClose={() => setActivationPassword(null)}
      >
        {activationPassword ? (
          <div className="space-y-4 text-sm text-slate-700">
            <p>
              {activationPassword.label} has been activated and password reset.
              Tell the user to log in with this temporary password. They will be
              forced to change it on next login.
            </p>
            {activationPassword.email ? (
              <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                {activationPassword.email}
              </p>
            ) : null}
            <div className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900">
              <p className="text-xs font-semibold uppercase tracking-wide">
                Temporary Password
              </p>
              <p className="mt-1 break-all font-mono text-base font-semibold">
                {activationPassword.temporaryPassword}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setActivationPassword(null)}
                className="w-1/2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Close
              </button>
              <button
                type="button"
                onClick={copyTemporaryPassword}
                className="w-1/2 rounded-lg bg-teal-600 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-700"
              >
                Copy Password
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </section>
  );
};

export default TenantUsersPage;

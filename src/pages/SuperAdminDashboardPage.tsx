import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { useAuthStore } from '../auth/authStore';
import Modal from '../components/Modal';
import Table from '../components/Table';
import {
  getSuperAdminStats,
  getSuperAdminTenants,
  getUsersByTenant,
} from '../services/superAdminService';
import type { Role, SuperAdminTenantAnalytics } from '../types';
import { getErrorMessage } from '../utils/error';
import { getUserPrimaryLabel } from '../utils/user';

const roleFilters: Array<Role | 'ALL'> = ['ALL', 'ADMIN', 'HR', 'EMPLOYEE'];
const USERS_PAGE_SIZE = 20;

const SuperAdminDashboardPage = () => {
  const role = useAuthStore((state) => state.role);

  const [selectedTenant, setSelectedTenant] = useState<SuperAdminTenantAnalytics | null>(
    null,
  );
  const [roleFilter, setRoleFilter] = useState<Role | 'ALL'>('ALL');
  const [page, setPage] = useState(0);

  const statsQuery = useQuery({
    queryKey: ['super-admin', 'stats'],
    queryFn: getSuperAdminStats,
    enabled: role === 'SUPER_ADMIN',
  });

  const tenantsQuery = useQuery({
    queryKey: ['super-admin', 'tenants'],
    queryFn: getSuperAdminTenants,
    enabled: role === 'SUPER_ADMIN',
  });

  const tenantUsersQuery = useQuery({
    queryKey: ['super-admin', 'tenant-users', selectedTenant?.tenantId, page],
    queryFn: () =>
      getUsersByTenant({
        tenantId: selectedTenant?.tenantId || '',
        page,
        size: USERS_PAGE_SIZE,
      }),
    enabled: Boolean(selectedTenant?.tenantId),
  });

  useEffect(() => {
    if (statsQuery.error) {
      toast.error(getErrorMessage(statsQuery.error));
    }
  }, [statsQuery.error]);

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

  const tenants = tenantsQuery.data ?? [];
  const summary = statsQuery.data;

  const filteredUsers = useMemo(() => {
    const users = tenantUsersQuery.data?.users ?? [];
    if (roleFilter === 'ALL') {
      return users;
    }

    return users.filter((user) => user.role === roleFilter);
  }, [roleFilter, tenantUsersQuery.data?.users]);

  const currentPage = tenantUsersQuery.data?.page ?? 0;
  const totalPages = tenantUsersQuery.data?.totalPages ?? 1;
  const canPrev = currentPage > 0;
  const canNext = currentPage + 1 < totalPages;

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Super Admin Dashboard</h2>
        <p className="mt-1 text-sm text-slate-600">
          Cross-tenant analytics and drill-down insights.
        </p>
      </div>

      {statsQuery.isLoading || tenantsQuery.isLoading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 shadow-sm">
          Loading analytics...
        </div>
      ) : null}

      {summary ? (
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Total Tenants
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{summary.totalTenants}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Total Users
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{summary.totalUsers}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Avg Users / Tenant
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {summary.avgUsersPerTenant}
            </p>
          </div>
        </div>
      ) : null}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900">Tenants Overview</h3>
        <div className="mt-4">
          <Table
            data={tenants}
            rowKey={(tenant) => tenant.tenantId}
            emptyMessage="No tenant analytics available."
            columns={[
              {
                key: 'tenantName',
                header: 'Tenant Name',
                render: (tenant) => tenant.tenantName,
              },
              {
                key: 'tenantCode',
                header: 'Tenant Code',
                render: (tenant) => tenant.tenantCode,
              },
              {
                key: 'totalUsers',
                header: 'Total Users',
                render: (tenant) => tenant.totalUsers,
              },
              {
                key: 'adminCount',
                header: 'Admins',
                render: (tenant) => tenant.adminCount,
              },
              {
                key: 'hrCount',
                header: 'HR',
                render: (tenant) => tenant.hrCount,
              },
              {
                key: 'employeeCount',
                header: 'Employees',
                render: (tenant) => tenant.employeeCount,
              },
              {
                key: 'actions',
                header: 'Drill-down',
                render: (tenant) => (
                  <button
                    type="button"
                    onClick={() => {
                      setRoleFilter('ALL');
                      setPage(0);
                      setSelectedTenant(tenant);
                    }}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    View Users
                  </button>
                ),
              },
            ]}
          />
        </div>
      </div>

      <Modal
        title={
          selectedTenant
            ? `Users in ${selectedTenant.tenantName} (${selectedTenant.tenantCode})`
            : 'Users by Tenant'
        }
        isOpen={Boolean(selectedTenant)}
        onClose={() => {
          setSelectedTenant(null);
          setPage(0);
        }}
      >
        {selectedTenant ? (
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="role-filter">
                Filter by Role
              </label>
              <select
                id="role-filter"
                value={roleFilter}
                onChange={(event) => {
                  setPage(0);
                  setRoleFilter(event.target.value as Role | 'ALL');
                }}
              >
                {roleFilters.map((filterRole) => (
                  <option key={filterRole} value={filterRole}>
                    {filterRole}
                  </option>
                ))}
              </select>
            </div>

            {tenantUsersQuery.isLoading ? (
              <p className="text-sm text-slate-600">Loading tenant users...</p>
            ) : (
              <>
                <Table
                  data={filteredUsers}
                  rowKey={(user) => user.userId || user.id || user.email}
                  emptyMessage="No users for selected role."
                  columns={[
                    {
                      key: 'fullName',
                      header: 'Full Name',
                      render: (user) => (
                        <div>
                          <p className="font-medium text-slate-900">{getUserPrimaryLabel(user)}</p>
                          <p className="text-xs text-slate-500">{user.userId || user.id || '--'}</p>
                        </div>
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
                      render: (user) => user.role,
                    },
                    {
                      key: 'designation',
                      header: 'Designation',
                      render: (user) => user.designation,
                    },
                  ]}
                />

                <div className="flex items-center justify-between pt-1">
                  <p className="text-xs text-slate-500">
                    Showing {filteredUsers.length} user(s) on page {currentPage + 1} of{' '}
                    {totalPages}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPage((prev) => Math.max(0, prev - 1))}
                      disabled={!canPrev || tenantUsersQuery.isFetching}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      onClick={() => setPage((prev) => prev + 1)}
                      disabled={!canNext || tenantUsersQuery.isFetching}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        ) : null}
      </Modal>
    </section>
  );
};

export default SuperAdminDashboardPage;

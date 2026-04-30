import { useEffect, useState, type ChangeEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

import { useAuthStore } from '../auth/authStore';
import LogoImage from '../components/LogoImage';
import Modal from '../components/Modal';
import Table from '../components/Table';
import {
  getSuperAdminStats,
  getSuperAdminTenants,
  updateTenantLogo,
  updateTenantStatus,
} from '../services/superAdminService';
import type { SuperAdminTenantAnalytics, TenantStatus } from '../types';
import { getTenantLogoUrl } from '../utils/assets';
import { getErrorMessage } from '../utils/error';

type TenantAction = 'ACTIVATE' | 'DEACTIVATE' | 'DELETE';

const acceptedLogoTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
const maxLogoSizeBytes = 2 * 1024 * 1024;

const tenantStatusLabel: Record<TenantStatus, string> = {
  ACTIVE: '🟢 ACTIVE',
  INACTIVE: '🟡 INACTIVE',
  DELETED: '🔴 DELETED',
};

const tenantStatusClass: Record<TenantStatus, string> = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
  INACTIVE: 'bg-amber-50 text-amber-800 ring-amber-100',
  DELETED: 'bg-rose-50 text-rose-700 ring-rose-100',
};

const normalizeTenantStatus = (status: SuperAdminTenantAnalytics['status']): TenantStatus => {
  if (status === 'INACTIVE' || status === 'DELETED') {
    return status;
  }

  return 'ACTIVE';
};

const dashboardSkeletonItems = ['stats-1', 'stats-2', 'stats-3'];
const tableSkeletonRows = ['row-1', 'row-2', 'row-3', 'row-4'];

const SuperAdminDashboardSkeleton = () => (
  <div className="space-y-4">
    <div className="grid gap-4 md:grid-cols-3">
      {dashboardSkeletonItems.map((item) => (
        <div key={item} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="h-3 w-28 animate-pulse rounded bg-slate-200" />
          <div className="mt-4 h-8 w-20 animate-pulse rounded bg-slate-200" />
        </div>
      ))}
    </div>
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="h-5 w-40 animate-pulse rounded bg-slate-200" />
      <div className="mt-5 space-y-3">
        {tableSkeletonRows.map((item) => (
          <div key={item} className="grid grid-cols-4 gap-4">
            <div className="h-4 animate-pulse rounded bg-slate-200" />
            <div className="h-4 animate-pulse rounded bg-slate-200" />
            <div className="h-4 animate-pulse rounded bg-slate-200" />
            <div className="h-4 animate-pulse rounded bg-slate-200" />
          </div>
        ))}
      </div>
    </div>
  </div>
);

const SuperAdminDashboardPage = () => {
  const queryClient = useQueryClient();
  const role = useAuthStore((state) => state.role);
  const [confirmation, setConfirmation] = useState<{
    action: Extract<TenantAction, 'DEACTIVATE' | 'DELETE'>;
    tenant: SuperAdminTenantAnalytics;
  } | null>(null);
  const [logoTenant, setLogoTenant] = useState<SuperAdminTenantAnalytics | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [logoInputKey, setLogoInputKey] = useState(0);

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

  const tenantStatusMutation = useMutation({
    mutationFn: updateTenantStatus,
    onSuccess: (_data, variables) => {
      const message =
        variables.status === 'ACTIVE'
          ? 'Tenant activated.'
          : variables.status === 'INACTIVE'
            ? 'Tenant deactivated.'
            : 'Tenant deleted.';

      toast.success(message);
      setConfirmation(null);
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'tenants'] });
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'stats'] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const tenantLogoMutation = useMutation({
    mutationFn: updateTenantLogo,
    onSuccess: () => {
      toast.success('Tenant logo updated.');
      setLogoTenant(null);
      setLogoFile(null);
      setLogoPreviewUrl(null);
      setLogoError(null);
      setLogoInputKey((key) => key + 1);
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'tenants'] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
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
    return () => {
      if (logoPreviewUrl) {
        URL.revokeObjectURL(logoPreviewUrl);
      }
    };
  }, [logoPreviewUrl]);

  const tenants = tenantsQuery.data ?? [];
  const summary = statsQuery.data;
  const isLoading = statsQuery.isLoading || tenantsQuery.isLoading;

  const handleTenantAction = (
    tenant: SuperAdminTenantAnalytics,
    action: TenantAction,
  ) => {
    const status = normalizeTenantStatus(tenant.status);

    if (status === 'DELETED') {
      return;
    }

    if (action === 'ACTIVATE') {
      if (status !== 'INACTIVE') {
        return;
      }
      tenantStatusMutation.mutate({ tenantId: tenant.tenantId, status: 'ACTIVE' });
      return;
    }

    if (action === 'DEACTIVATE' && status === 'ACTIVE') {
      setConfirmation({ action, tenant });
      return;
    }

    if (action === 'DELETE' && status === 'ACTIVE') {
      setConfirmation({ action, tenant });
    }
  };

  const confirmTenantAction = () => {
    if (!confirmation) {
      return;
    }

    tenantStatusMutation.mutate({
      tenantId: confirmation.tenant.tenantId,
      status: confirmation.action === 'DEACTIVATE' ? 'INACTIVE' : 'DELETED',
    });
  };

  const openLogoModal = (tenant: SuperAdminTenantAnalytics) => {
    setLogoTenant(tenant);
    setLogoFile(null);
    setLogoPreviewUrl(null);
    setLogoError(null);
    setLogoInputKey((key) => key + 1);
  };

  const closeLogoModal = () => {
    if (tenantLogoMutation.isPending) {
      return;
    }

    setLogoTenant(null);
    setLogoFile(null);
    setLogoPreviewUrl(null);
    setLogoError(null);
    setLogoInputKey((key) => key + 1);
  };

  const onLogoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setLogoError(null);

    if (!file) {
      setLogoFile(null);
      setLogoPreviewUrl(null);
      return;
    }

    if (!acceptedLogoTypes.includes(file.type)) {
      setLogoFile(null);
      setLogoPreviewUrl(null);
      setLogoError('Upload a PNG, JPG, WebP, or SVG logo.');
      return;
    }

    if (file.size > maxLogoSizeBytes) {
      setLogoFile(null);
      setLogoPreviewUrl(null);
      setLogoError('Logo must be 2 MB or smaller.');
      return;
    }

    setLogoFile(file);
    setLogoPreviewUrl(URL.createObjectURL(file));
  };

  const submitLogo = () => {
    if (!logoTenant) {
      return;
    }

    if (!logoFile) {
      setLogoError('Choose a logo to upload.');
      return;
    }

    if (logoError) {
      return;
    }

    tenantLogoMutation.mutate({
      tenantId: logoTenant.tenantId,
      logo: logoFile,
    });
  };

  const confirmationTitle =
    confirmation?.action === 'DEACTIVATE' ? 'Deactivate Tenant' : 'Delete Tenant';
  const confirmationMessage =
    confirmation?.action === 'DEACTIVATE'
      ? 'All users including admins will lose access immediately.'
      : 'This will permanently mark tenant as deleted. Data will not be removed.';

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Super Admin Dashboard</h2>
        <p className="mt-1 text-sm text-slate-600">
          Cross-tenant analytics and drill-down insights.
        </p>
      </div>

      {isLoading ? <SuperAdminDashboardSkeleton /> : null}

      {!isLoading && summary ? (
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

      {!isLoading ? (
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
                  render: (tenant) => {
                    const logoUrl = getTenantLogoUrl(tenant);

                    return (
                      <div className="flex items-center gap-3">
                        {logoUrl ? (
                          <LogoImage
                            src={logoUrl}
                            alt={`${tenant.tenantName} logo`}
                            fallbackLabel={tenant.tenantCode}
                            frameClassName="flex h-10 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white px-2"
                            imageClassName="max-h-7 max-w-full object-contain"
                            fallbackClassName="text-[10px] font-semibold uppercase tracking-wide text-slate-500"
                          />
                        ) : null}
                        <div>
                          <p className="font-medium text-slate-900">{tenant.tenantName}</p>
                          <p className="text-xs text-slate-500">{tenant.tenantId}</p>
                        </div>
                      </div>
                    );
                  },
                },
                {
                  key: 'tenantCode',
                  header: 'Tenant Code',
                  render: (tenant) => tenant.tenantCode,
                },
                {
                  key: 'status',
                  header: 'Status',
                  render: (tenant) => {
                    const status = normalizeTenantStatus(tenant.status);

                    return (
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${tenantStatusClass[status]}`}
                      >
                        {tenantStatusLabel[status]}
                      </span>
                    );
                  },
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
                  header: 'Actions',
                  render: (tenant) => {
                    const status = normalizeTenantStatus(tenant.status);
                    const isUpdating =
                      tenantStatusMutation.isPending &&
                      tenantStatusMutation.variables?.tenantId === tenant.tenantId;
                    const viewUsersButton = (
                      <Link
                        to={`/super-admin/tenants/${tenant.tenantId}/users`}
                        state={{ tenant }}
                        className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-100"
                      >
                        View Users
                      </Link>
                    );
                    const logoButton = (
                      <button
                        type="button"
                        onClick={() => openLogoModal(tenant)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Update Logo
                      </button>
                    );

                    if (status === 'DELETED') {
                      return (
                        <div className="flex flex-wrap gap-2">
                          {viewUsersButton}
                          <button
                            type="button"
                            disabled
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-400"
                          >
                            No status actions
                          </button>
                        </div>
                      );
                    }

                    if (status === 'INACTIVE') {
                      return (
                        <div className="flex flex-wrap gap-2">
                          {viewUsersButton}
                          {logoButton}
                          <button
                            type="button"
                            onClick={() => handleTenantAction(tenant, 'ACTIVATE')}
                            disabled={isUpdating}
                            className="rounded-lg bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-200 disabled:cursor-not-allowed disabled:opacity-70"
                          >
                            {isUpdating ? 'Activating...' : 'Activate'}
                          </button>
                        </div>
                      );
                    }

                    return (
                      <div className="flex flex-wrap gap-2">
                        {viewUsersButton}
                        {logoButton}
                        <button
                          type="button"
                          onClick={() => handleTenantAction(tenant, 'DEACTIVATE')}
                          disabled={isUpdating}
                          className="rounded-lg bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-70"
                        >
                          Deactivate
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTenantAction(tenant, 'DELETE')}
                          disabled={isUpdating}
                          className="rounded-lg bg-rose-100 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-200 disabled:cursor-not-allowed disabled:opacity-70"
                        >
                          Delete
                        </button>
                      </div>
                    );
                  },
                },
              ]}
            />
          </div>
        </div>
      ) : null}

      <Modal
        title={confirmationTitle}
        isOpen={Boolean(confirmation)}
        onClose={() => setConfirmation(null)}
        closable={!tenantStatusMutation.isPending}
      >
        <div className="space-y-4 text-sm text-slate-700">
          <p>{confirmationMessage}</p>
          {confirmation ? (
            <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
              <span className="block font-semibold text-slate-700">
                {confirmation.tenant.tenantName}
              </span>
              <span>{confirmation.tenant.tenantCode}</span>
            </p>
          ) : null}
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => setConfirmation(null)}
              disabled={tenantStatusMutation.isPending}
              className="w-1/2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-70"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmTenantAction}
              disabled={tenantStatusMutation.isPending}
              className="w-1/2 rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {tenantStatusMutation.isPending ? 'Saving...' : 'Confirm'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        title="Update Tenant Logo"
        isOpen={Boolean(logoTenant)}
        onClose={closeLogoModal}
        closable={!tenantLogoMutation.isPending}
      >
        <div className="space-y-4 text-sm text-slate-700">
          {logoTenant ? (
            <div>
              <p className="font-semibold text-slate-900">{logoTenant.tenantName}</p>
              <p className="text-xs text-slate-500">{logoTenant.tenantCode}</p>
              {getTenantLogoUrl(logoTenant) ? (
                <LogoImage
                  src={getTenantLogoUrl(logoTenant)}
                  alt={`${logoTenant.tenantName} current logo`}
                  fallbackLabel={logoTenant.tenantCode}
                  frameClassName="mt-3 flex h-16 items-center rounded-xl border border-slate-200 bg-slate-50 px-4"
                  imageClassName="max-h-12 max-w-full object-contain"
                />
              ) : null}
            </div>
          ) : null}

          <div>
            <label
              htmlFor="tenant-logo-update"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Logo
            </label>
            <input
              key={logoInputKey}
              id="tenant-logo-update"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={onLogoChange}
            />
            {logoError ? (
              <p className="mt-1 text-xs text-rose-600">{logoError}</p>
            ) : (
              <p className="mt-1 text-xs text-slate-500">
                PNG, JPG, WebP, or SVG. Max 2 MB.
              </p>
            )}
          </div>

          {logoPreviewUrl ? (
            <div className="flex h-20 items-center rounded-xl border border-slate-200 bg-slate-50 px-4">
              <img
                src={logoPreviewUrl}
                alt="Selected tenant logo preview"
                className="max-h-14 max-w-full object-contain"
              />
            </div>
          ) : null}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={closeLogoModal}
              disabled={tenantLogoMutation.isPending}
              className="w-1/2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-70"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={submitLogo}
              disabled={tenantLogoMutation.isPending}
              className="w-1/2 rounded-lg bg-teal-600 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {tenantLogoMutation.isPending ? 'Uploading...' : 'Upload Logo'}
            </button>
          </div>
        </div>
      </Modal>
    </section>
  );
};

export default SuperAdminDashboardPage;

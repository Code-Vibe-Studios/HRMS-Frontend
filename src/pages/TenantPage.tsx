import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';

import { createTenant } from '../services/tenantService';
import type { Tenant } from '../types';
import { getErrorMessage } from '../utils/error';

const createTenantSchema = z.object({
  name: z.string().min(2, 'Tenant name is required.'),
  tenantCode: z
    .string()
    .min(2, 'Tenant code is required.')
    .regex(
      /^[A-Za-z0-9_]+$/,
      'Use letters, numbers, or underscore only.',
    ),
  adminEmail: z.string().email('Enter a valid email address.'),
  adminPassword: z
    .string()
    .min(8, 'Admin password should be at least 8 characters.'),
  adminDesignation: z.string().min(2, 'Admin designation is required.'),
});

type CreateTenantFormValues = z.infer<typeof createTenantSchema>;

const TenantPage = () => {
  const [createdTenant, setCreatedTenant] = useState<Tenant | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<CreateTenantFormValues>({
    resolver: zodResolver(createTenantSchema),
    defaultValues: {
      name: '',
      tenantCode: '',
      adminEmail: '',
      adminPassword: '',
      adminDesignation: '',
    },
  });

  const createTenantMutation = useMutation({
    mutationFn: createTenant,
    onSuccess: (data) => {
      setCreatedTenant(data);
      reset();
      toast.success('Tenant created successfully.');
    },
    onError: (error) => {
      const message = getErrorMessage(error);
      setError('root', { message });
      toast.error(message);
    },
  });

  const onSubmit = (values: CreateTenantFormValues) => {
    createTenantMutation.mutate({
      ...values,
      tenantCode: values.tenantCode.trim().toUpperCase(),
    });
  };

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Tenant Management</h2>
        <p className="mt-1 text-sm text-slate-600">
          Create and onboard new tenant workspaces.
        </p>
      </div>

      <div className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900">Create Tenant</h3>

        <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit(onSubmit)}>
          <div className="sm:col-span-2">
            <label htmlFor="name" className="mb-1 block text-sm font-medium text-slate-700">
              Tenant Name
            </label>
            <input id="name" type="text" {...register('name')} />
            {errors.name ? (
              <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>
            ) : null}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="tenantCode"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Tenant Code
            </label>
            <input
              id="tenantCode"
              type="text"
              placeholder="ACME"
              {...register('tenantCode')}
            />
            {errors.tenantCode ? (
              <p className="mt-1 text-xs text-rose-600">{errors.tenantCode.message}</p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="adminEmail"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Admin Email
            </label>
            <input id="adminEmail" type="email" {...register('adminEmail')} />
            {errors.adminEmail ? (
              <p className="mt-1 text-xs text-rose-600">{errors.adminEmail.message}</p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="adminPassword"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Admin Password
            </label>
            <input id="adminPassword" type="password" {...register('adminPassword')} />
            {errors.adminPassword ? (
              <p className="mt-1 text-xs text-rose-600">{errors.adminPassword.message}</p>
            ) : null}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="adminDesignation"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Admin Designation
            </label>
            <input id="adminDesignation" type="text" {...register('adminDesignation')} />
            {errors.adminDesignation ? (
              <p className="mt-1 text-xs text-rose-600">
                {errors.adminDesignation.message}
              </p>
            ) : null}
          </div>

          {errors.root?.message ? (
            <p className="sm:col-span-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {errors.root.message}
            </p>
          ) : null}

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={createTenantMutation.isPending}
              className="w-full rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {createTenantMutation.isPending ? 'Creating...' : 'Create Tenant'}
            </button>
          </div>
        </form>
      </div>

      {createdTenant ? (
        <div className="max-w-2xl rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <h4 className="text-sm font-semibold uppercase tracking-wide text-emerald-700">
            Tenant Created
          </h4>
          <div className="mt-3 grid gap-2 text-sm text-emerald-900 sm:grid-cols-2">
            <p>
              <span className="font-semibold">ID:</span> {createdTenant.id}
            </p>
            <p>
              <span className="font-semibold">Name:</span> {createdTenant.name}
            </p>
            {createdTenant.tenantCode ? (
              <p>
                <span className="font-semibold">Tenant Code:</span>{' '}
                {createdTenant.tenantCode}
              </p>
            ) : null}
            {createdTenant.adminUserId ? (
              <p>
                <span className="font-semibold">Admin User ID:</span>{' '}
                {createdTenant.adminUserId}
              </p>
            ) : null}
            {createdTenant.databaseName ? (
              <p>
                <span className="font-semibold">Database:</span>{' '}
                {createdTenant.databaseName}
              </p>
            ) : null}
            {createdTenant.adminEmail ? (
              <p>
                <span className="font-semibold">Admin Email:</span>{' '}
                {createdTenant.adminEmail}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
};

export default TenantPage;

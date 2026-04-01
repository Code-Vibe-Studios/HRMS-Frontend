import { useEffect, useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';

import { hasValidSession, useAuthStore } from '../auth/authStore';
import { login } from '../services/authService';
import type { Role } from '../types';
import { getErrorMessage } from '../utils/error';
import { getDefaultRouteForRole } from '../utils/role';

const loginSchema = z
  .object({
    email: z.string().email('Enter a valid email address.'),
    password: z.string().min(1, 'Password is required.'),
    tenantCode: z.string().optional(),
    isSuperAdmin: z.boolean(),
  })
  .superRefine((values, context) => {
    if (!values.isSuperAdmin && !values.tenantCode?.trim()) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['tenantCode'],
        message: 'Tenant code is required for non-superadmin users.',
      });
    }
  });

type LoginFormValues = z.infer<typeof loginSchema>;

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const token = useAuthStore((state) => state.token);
  const role = useAuthStore((state) => state.role);
  const mustChangePassword = useAuthStore((state) => state.mustChangePassword);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const setAuth = useAuthStore((state) => state.setAuth);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const isAuthenticated = useAuthStore(hasValidSession);
  const hasValidatedInitialSession = useRef(false);

  const redirectAfterLogin = (targetPath: string) => {
    window.location.replace(targetPath);
  };

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      tenantCode: '',
      isSuperAdmin: false,
    },
  });

  const isSuperAdmin = useWatch({
    control,
    name: 'isSuperAdmin',
    defaultValue: false,
  });

  const loginMutation = useMutation({
    mutationFn: login,
    onSuccess: (data, variables) => {
      const requiresPasswordReset = Boolean(data.mustChangePassword ?? data.isFirstLogin);

      setAuth({
        ...data,
        mustChangePassword: requiresPasswordReset,
        tenantCode:
          data.tenantCode ??
          (data.role === 'SUPER_ADMIN' ? null : variables.tenantCode ?? null),
      });
      toast.success('Login successful.');

      if (requiresPasswordReset) {
        navigate('/change-password', { replace: true });
        return;
      }

      const fromPath = (location.state as { from?: { pathname?: string } } | null)
        ?.from?.pathname;
      const fallbackPath = getDefaultRouteForRole(data.role as Role);
      const redirectPath = fromPath && fromPath !== '/login' ? fromPath : fallbackPath;

      redirectAfterLogin(redirectPath);
    },
    onError: (error) => {
      const message = getErrorMessage(error);
      setError('root', { message });
      toast.error(message);
    },
  });

  const onSubmit = (values: LoginFormValues) => {
    loginMutation.mutate({
      email: values.email,
      password: values.password,
      tenantCode: values.isSuperAdmin
        ? undefined
        : values.tenantCode?.trim().toUpperCase(),
    });
  };

  useEffect(() => {
    if (!hasHydrated || hasValidatedInitialSession.current) {
      return;
    }

    hasValidatedInitialSession.current = true;

    if (token && !isAuthenticated) {
      clearAuth();
    }
  }, [clearAuth, hasHydrated, isAuthenticated, token]);

  if (!hasHydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Loading session...
      </div>
    );
  }

  if (isAuthenticated) {
    return (
      <Navigate
        to={mustChangePassword ? '/change-password' : getDefaultRouteForRole(role)}
        replace
      />
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_#cffafe,_#f8fafc_58%)] p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-600">
          Multi-tenant HRMS
        </p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Sign in</h1>
        <p className="mt-1 text-sm text-slate-500">
          Tenant code is mandatory for non-superadmin users.
        </p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit(onSubmit)}>
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700">
              Email
            </label>
            <input id="email" type="email" {...register('email')} />
            {errors.email ? (
              <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Password
            </label>
            <input id="password" type="password" {...register('password')} />
            {errors.password ? (
              <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="tenantCode"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Tenant Code
            </label>
            <input
              id="tenantCode"
              type="text"
              placeholder="Enter company code (e.g., ACME)"
              disabled={isSuperAdmin}
              {...register('tenantCode')}
            />
            {errors.tenantCode ? (
              <p className="mt-1 text-xs text-rose-600">{errors.tenantCode.message}</p>
            ) : null}
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" className="h-4 w-4" {...register('isSuperAdmin')} />
            Login as MOUNISH.
          </label>

          {errors.root?.message ? (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {errors.root.message}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loginMutation.isPending}
            className="w-full rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loginMutation.isPending ? 'Signing in...' : 'Login'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;

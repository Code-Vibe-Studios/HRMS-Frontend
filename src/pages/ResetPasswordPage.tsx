import { useMutation } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Navigate, useNavigate } from 'react-router-dom';
import { z } from 'zod';

import { useAuthStore } from '../auth/authStore';
import { resetPassword } from '../services/authService';
import { getErrorMessage } from '../utils/error';
import { getDefaultRouteForRole } from '../utils/role';
import { getUserPrimaryLabel } from '../utils/user';

const resetPasswordSchema = z
  .object({
    newPassword: z.string().min(8, 'New password should be at least 8 characters.'),
    confirmPassword: z.string().min(1, 'Confirm your new password.'),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

const ResetPasswordPage = () => {
  const navigate = useNavigate();
  const role = useAuthStore((state) => state.role);
  const email = useAuthStore((state) => state.email);
  const fullName = useAuthStore((state) => state.fullName);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const mustChangePassword = useAuthStore((state) => state.mustChangePassword);
  const setPasswordResetComplete = useAuthStore((state) => state.setPasswordResetComplete);
  const displayName = getUserPrimaryLabel({ fullName, email });

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: '',
      confirmPassword: '',
    },
  });

  const mutation = useMutation({
    mutationFn: resetPassword,
    onSuccess: () => {
      toast.success('Password updated successfully.');
      setPasswordResetComplete();
      reset();
      navigate(getDefaultRouteForRole(role), { replace: true });
    },
    onError: (error) => {
      const message = getErrorMessage(error);
      setError('root', { message });
      toast.error(message);
    },
  });

  const onSubmit = (values: ResetPasswordFormValues) => {
    mutation.mutate({
      newPassword: values.newPassword,
    });
  };

  if (!hasHydrated) {
    return null;
  }

  if (!mustChangePassword) {
    return <Navigate to={getDefaultRouteForRole(role)} replace />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_#ecfeff,_#f8fafc_60%)] p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-600">
          Security Check
        </p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Reset your password</h1>
        <p className="mt-2 text-sm text-slate-600">
          Your account needs a new password before you can continue.
        </p>
        {email || fullName ? (
          <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
            Signed in as <span className="font-semibold">{displayName}</span>
            {fullName && email ? (
              <span className="block text-xs font-normal text-slate-500">{email}</span>
            ) : null}
          </p>
        ) : null}

        <form className="mt-6 space-y-4" onSubmit={handleSubmit(onSubmit)}>
          <div>
            <label
              htmlFor="newPassword"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              New Password
            </label>
            <input id="newPassword" type="password" {...register('newPassword')} />
            {errors.newPassword ? (
              <p className="mt-1 text-xs text-rose-600">{errors.newPassword.message}</p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Confirm Password
            </label>
            <input id="confirmPassword" type="password" {...register('confirmPassword')} />
            {errors.confirmPassword ? (
              <p className="mt-1 text-xs text-rose-600">{errors.confirmPassword.message}</p>
            ) : null}
          </div>

          {errors.root?.message ? (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {errors.root.message}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {mutation.isPending ? 'Updating...' : 'Reset Password'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ResetPasswordPage;

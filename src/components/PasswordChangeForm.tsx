import { useMutation } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';

import { updateProfilePassword } from '../services/profileService';
import { getErrorMessage } from '../utils/error';

const passwordStrengthPattern =
  /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

const passwordSchema = z
  .object({
    oldPassword: z.string().min(1, 'Old password is required.'),
    newPassword: z
      .string()
      .min(8, 'New password should be at least 8 characters.')
      .regex(
        passwordStrengthPattern,
        'Use at least 8 characters with 1 uppercase letter, 1 number, and 1 special character.',
      ),
    confirmPassword: z.string().min(1, 'Confirm your new password.'),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  })
  .refine((value) => value.oldPassword !== value.newPassword, {
    path: ['newPassword'],
    message: 'New password must be different from old password.',
  });

type PasswordFormValues = z.infer<typeof passwordSchema>;

interface PasswordChangeFormProps {
  onSuccess?: () => void;
  submitLabel?: string;
}

const PasswordChangeForm = ({
  onSuccess,
  submitLabel = 'Change Password',
}: PasswordChangeFormProps) => {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      oldPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const mutation = useMutation({
    mutationFn: updateProfilePassword,
    onSuccess: () => {
      toast.success('Password changed successfully.');
      reset();
      onSuccess?.();
    },
    onError: (error) => {
      const message = getErrorMessage(error);
      setError('root', { message });
      toast.error(message);
    },
  });

  const onSubmit = (values: PasswordFormValues) => {
    mutation.mutate({
      oldPassword: values.oldPassword,
      newPassword: values.newPassword,
    });
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
      <div>
        <label
          className="mb-1 block text-sm font-medium text-slate-700"
          htmlFor="oldPassword"
        >
          Old Password
        </label>
        <input id="oldPassword" type="password" {...register('oldPassword')} />
        {errors.oldPassword ? (
          <p className="mt-1 text-xs text-rose-600">{errors.oldPassword.message}</p>
        ) : null}
      </div>

      <div>
        <label
          className="mb-1 block text-sm font-medium text-slate-700"
          htmlFor="newPassword"
        >
          New Password
        </label>
        <input id="newPassword" type="password" {...register('newPassword')} />
        {errors.newPassword ? (
          <p className="mt-1 text-xs text-rose-600">{errors.newPassword.message}</p>
        ) : (
          <p className="mt-1 text-xs text-slate-500">
            Minimum 8 characters with 1 uppercase letter, 1 number, and 1 special
            character.
          </p>
        )}
      </div>

      <div>
        <label
          className="mb-1 block text-sm font-medium text-slate-700"
          htmlFor="confirmPassword"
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
        {mutation.isPending ? 'Updating...' : submitLabel}
      </button>
    </form>
  );
};

export default PasswordChangeForm;

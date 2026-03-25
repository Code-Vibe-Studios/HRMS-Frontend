import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import type {
  CreateLeavePolicyPayload,
  LeavePolicy,
  LeaveType,
} from '../types';

const leavePolicySchema = z.object({
  accrualType: z.enum(['MONTHLY', 'YEARLY']),
  accrualRate: z.coerce
    .number()
    .min(0, 'Accrual rate cannot be negative.'),
  maxCarryForward: z.coerce
    .number()
    .min(0, 'Carry forward cannot be negative.'),
  allowNegative: z.boolean(),
  probationMonths: z.coerce
    .number()
    .min(0, 'Probation months cannot be negative.'),
});

type LeavePolicyFormValues = z.output<typeof leavePolicySchema>;
type LeavePolicyFormInput = z.input<typeof leavePolicySchema>;

interface LeavePolicyFormProps {
  leaveType: LeaveType;
  policy?: LeavePolicy;
  isSaving: boolean;
  onSave: (payload: CreateLeavePolicyPayload) => Promise<void>;
}

const getDefaultFormValues = (
  policy?: LeavePolicy,
): LeavePolicyFormInput => ({
  accrualType: policy?.accrualType ?? 'MONTHLY',
  accrualRate: policy?.accrualRate ?? 1,
  maxCarryForward: policy?.maxCarryForward ?? 0,
  allowNegative: policy?.allowNegative ?? false,
  probationMonths: policy?.probationMonths ?? 0,
});

const LeavePolicyForm = ({
  leaveType,
  policy,
  isSaving,
  onSave,
}: LeavePolicyFormProps) => {
  const form = useForm<LeavePolicyFormInput, undefined, LeavePolicyFormValues>({
    resolver: zodResolver(leavePolicySchema),
    defaultValues: getDefaultFormValues(policy),
  });

  useEffect(() => {
    form.reset(getDefaultFormValues(policy));
  }, [form, policy]);

  const handleSubmit = async (values: LeavePolicyFormValues) => {
    try {
      await onSave({
        leaveTypeId: leaveType.id,
        accrualType: values.accrualType,
        accrualRate: values.accrualRate,
        maxCarryForward: values.maxCarryForward,
        allowNegative: values.allowNegative,
        probationMonths: values.probationMonths,
      });
      form.reset(values);
    } catch {
      return;
    }
  };

  return (
    <form
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      onSubmit={form.handleSubmit(handleSubmit)}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold text-slate-900">{leaveType.name}</h3>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                policy
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {policy ? 'Configured' : 'Not configured'}
            </span>
            {!leaveType.isActive ? (
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                Inactive leave type
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Annual limit: {leaveType.annualLimit} days
          </p>
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSaving ? 'Saving...' : policy ? 'Save Changes' : 'Create Policy'}
        </button>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div>
          <label
            className="mb-1 block text-sm font-medium text-slate-700"
            htmlFor={`accrual-type-${leaveType.id}`}
          >
            Accrual Type
          </label>
          <select
            id={`accrual-type-${leaveType.id}`}
            {...form.register('accrualType')}
          >
            <option value="MONTHLY">Monthly</option>
            <option value="YEARLY">Yearly</option>
          </select>
          {form.formState.errors.accrualType ? (
            <p className="mt-1 text-xs text-rose-600">
              {form.formState.errors.accrualType.message}
            </p>
          ) : null}
        </div>

        <div>
          <label
            className="mb-1 block text-sm font-medium text-slate-700"
            htmlFor={`accrual-rate-${leaveType.id}`}
          >
            Accrual Rate
          </label>
          <input
            id={`accrual-rate-${leaveType.id}`}
            type="number"
            min="0"
            step="0.01"
            {...form.register('accrualRate')}
          />
          {form.formState.errors.accrualRate ? (
            <p className="mt-1 text-xs text-rose-600">
              {form.formState.errors.accrualRate.message}
            </p>
          ) : null}
        </div>

        <div>
          <label
            className="mb-1 block text-sm font-medium text-slate-700"
            htmlFor={`max-carry-forward-${leaveType.id}`}
          >
            Max Carry Forward
          </label>
          <input
            id={`max-carry-forward-${leaveType.id}`}
            type="number"
            min="0"
            step="1"
            {...form.register('maxCarryForward')}
          />
          {form.formState.errors.maxCarryForward ? (
            <p className="mt-1 text-xs text-rose-600">
              {form.formState.errors.maxCarryForward.message}
            </p>
          ) : null}
        </div>

        <div>
          <label
            className="mb-1 block text-sm font-medium text-slate-700"
            htmlFor={`probation-period-${leaveType.id}`}
          >
            Probation Period (Months)
          </label>
          <input
            id={`probation-period-${leaveType.id}`}
            type="number"
            min="0"
            step="1"
            {...form.register('probationMonths')}
          />
          {form.formState.errors.probationMonths ? (
            <p className="mt-1 text-xs text-rose-600">
              {form.formState.errors.probationMonths.message}
            </p>
          ) : null}
        </div>
      </div>

      <label className="mt-4 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
        <div>
          <p className="text-sm font-medium text-slate-700">Allow Negative Balance</p>
          <p className="text-xs text-slate-500">
            Enable this leave type to go below zero when needed.
          </p>
        </div>
        <input
          type="checkbox"
          className="h-5 w-5"
          {...form.register('allowNegative')}
        />
      </label>
    </form>
  );
};

export default LeavePolicyForm;

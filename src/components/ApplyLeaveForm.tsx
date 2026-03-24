import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';

import type {
  ApplyLeavePayload,
  HrUserOption,
  LeaveBalance as LeaveBalanceItem,
  LeaveType,
  Role,
  User,
} from '../types';
import { getInclusiveDayCount } from '../utils/date';
import { hasCompleteLeaveBalance } from '../utils/leaveBalance';

const applyLeaveSchema = z
  .object({
    leaveTypeId: z.string().min(1, 'Leave type is required.'),
    fromDate: z.string().min(1, 'From date is required.'),
    toDate: z.string().min(1, 'To date is required.'),
    assignedToUserId: z.string().min(1, 'Assignee is required.'),
  })
  .refine((value) => new Date(value.toDate) >= new Date(value.fromDate), {
    path: ['toDate'],
    message: 'To date must be on or after from date.',
  });

type ApplyLeaveFormValues = z.infer<typeof applyLeaveSchema>;

type AssignableUser = HrUserOption | User;

interface ApplyLeaveFormProps {
  role: Role;
  leaveTypes: LeaveType[];
  balances: LeaveBalanceItem[];
  assignableUsers: AssignableUser[];
  isMetaLoading: boolean;
  isSubmitting: boolean;
  submitError?: string | null;
  onSubmit: (payload: ApplyLeavePayload) => Promise<void>;
}

const normalize = (value: string | null | undefined) =>
  (value ?? '').trim().toLowerCase();

const ApplyLeaveForm = ({
  role,
  leaveTypes,
  balances,
  assignableUsers,
  isMetaLoading,
  isSubmitting,
  submitError,
  onSubmit,
}: ApplyLeaveFormProps) => {
  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<ApplyLeaveFormValues>({
    resolver: zodResolver(applyLeaveSchema),
    defaultValues: {
      leaveTypeId: '',
      fromDate: '',
      toDate: '',
      assignedToUserId: '',
    },
  });

  const selectedLeaveTypeId = useWatch({
    control,
    name: 'leaveTypeId',
    defaultValue: '',
  });

  const fromDate = useWatch({
    control,
    name: 'fromDate',
    defaultValue: '',
  });

  const toDate = useWatch({
    control,
    name: 'toDate',
    defaultValue: '',
  });

  const assignedToUserId = useWatch({
    control,
    name: 'assignedToUserId',
    defaultValue: '',
  });

  useEffect(() => {
    if (leaveTypes.length === 1 && !selectedLeaveTypeId) {
      setValue('leaveTypeId', leaveTypes[0].id);
      return;
    }

    if (
      selectedLeaveTypeId &&
      !leaveTypes.some((leaveType) => leaveType.id === selectedLeaveTypeId)
    ) {
      setValue('leaveTypeId', '');
    }
  }, [leaveTypes, selectedLeaveTypeId, setValue]);

  const selectedLeaveType =
    leaveTypes.find((leaveType) => leaveType.id === selectedLeaveTypeId) ?? null;

  const selectedBalance =
    balances.find(
      (balance) =>
        balance.leaveTypeId === selectedLeaveType?.id ||
        normalize(balance.leaveTypeName) === normalize(selectedLeaveType?.name) ||
        normalize(balance.leaveType) === normalize(selectedLeaveType?.name),
    ) ?? null;

  const requestedDays = getInclusiveDayCount(fromDate, toDate);
  const hasCompleteSelectedBalance = hasCompleteLeaveBalance(selectedBalance);
  const selectedRemainingBalance = hasCompleteSelectedBalance ? selectedBalance.remaining : null;
  const hasInsufficientBalance = Boolean(
    selectedLeaveType &&
      selectedRemainingBalance !== null &&
      requestedDays > selectedRemainingBalance,
  );
  const hasPendingBalanceDetails = Boolean(
    selectedLeaveType && selectedBalance && !hasCompleteSelectedBalance && !isMetaLoading,
  );
  const hasMissingBalanceConfig = Boolean(
    selectedLeaveType && !selectedBalance && !isMetaLoading,
  );
  const hasNoLeaveTypes = !isMetaLoading && !leaveTypes.length;
  const isAssigneeSelectionBlocked = !assignableUsers.length;
  const isSubmitDisabled =
    isSubmitting ||
    isMetaLoading ||
    hasNoLeaveTypes ||
    !selectedLeaveTypeId ||
    hasInsufficientBalance ||
    hasPendingBalanceDetails ||
    hasMissingBalanceConfig ||
    !assignedToUserId ||
    isAssigneeSelectionBlocked;

  const handleFormSubmit = async (values: ApplyLeaveFormValues) => {
    try {
      await onSubmit({
        leaveTypeId: values.leaveTypeId,
        fromDate: values.fromDate,
        toDate: values.toDate,
        assignedToUserId: values.assignedToUserId.trim(),
      });
      reset({
        leaveTypeId: leaveTypes.length === 1 ? leaveTypes[0].id : '',
        fromDate: '',
        toDate: '',
        assignedToUserId: '',
      });
    } catch {
      return;
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900">Apply Leave</h3>

      <form className="mt-4 grid gap-4 md:grid-cols-4" onSubmit={handleSubmit(handleFormSubmit)}>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="leaveTypeId">
            Leave Type
          </label>
          <select id="leaveTypeId" {...register('leaveTypeId')} disabled={isMetaLoading}>
            <option value="">Select leave type</option>
            {leaveTypes.map((leaveType) => (
              <option key={leaveType.id} value={leaveType.id}>
                {leaveType.name}
              </option>
            ))}
          </select>
          {errors.leaveTypeId ? (
            <p className="mt-1 text-xs text-rose-600">{errors.leaveTypeId.message}</p>
          ) : null}
          {selectedBalance && hasCompleteSelectedBalance ? (
            <p className="mt-1 text-xs text-slate-500">
              Remaining for {selectedLeaveType?.name}: {selectedRemainingBalance} day(s)
            </p>
          ) : null}
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="fromDate">
            From Date
          </label>
          <input id="fromDate" type="date" {...register('fromDate')} />
          {errors.fromDate ? (
            <p className="mt-1 text-xs text-rose-600">{errors.fromDate.message}</p>
          ) : null}
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="toDate">
            To Date
          </label>
          <input id="toDate" type="date" {...register('toDate')} />
          {errors.toDate ? (
            <p className="mt-1 text-xs text-rose-600">{errors.toDate.message}</p>
          ) : null}
        </div>

        <div>
          <label
            className="mb-1 block text-sm font-medium text-slate-700"
            htmlFor="assignedToUserId"
          >
            {role === 'EMPLOYEE' ? 'Select HR' : 'Assign To'}
          </label>
          <select
            id="assignedToUserId"
            {...register('assignedToUserId')}
            disabled={isMetaLoading}
          >
            <option value="">
              {role === 'EMPLOYEE' ? 'Select HR' : 'Select approver'}
            </option>
            {assignableUsers.map((assignee) => (
              <option key={assignee.id} value={assignee.id}>
                {assignee.name?.trim()
                  ? `${assignee.name} (${assignee.id})`
                  : `${assignee.email} (${assignee.id})`}
              </option>
            ))}
          </select>
          {errors.assignedToUserId ? (
            <p className="mt-1 text-xs text-rose-600">
              {errors.assignedToUserId.message}
            </p>
          ) : null}
          {role === 'EMPLOYEE' ? (
            <p className="mt-1 text-xs text-slate-500">
              Choose an HR approver from your tenant.
            </p>
          ) : role === 'HR' ? (
            <p className="mt-1 text-xs text-slate-500">
              Choose an ADMIN approver from your tenant.
            </p>
          ) : null}
        </div>

        {selectedLeaveTypeId && requestedDays > 0 ? (
          <p className="md:col-span-4 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
            Requested days: {requestedDays}
          </p>
        ) : null}

        {hasInsufficientBalance ? (
          <p className="md:col-span-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            Insufficient leave balance for {selectedLeaveType?.name}. Reduce days or select
            another leave type.
          </p>
        ) : null}

        {hasMissingBalanceConfig ? (
          <p className="md:col-span-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
            Leave balance is not configured for {selectedLeaveType?.name} yet.
          </p>
        ) : null}

        {hasPendingBalanceDetails ? (
          <p className="md:col-span-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
            Leave balance details for {selectedLeaveType?.name} are still loading.
          </p>
        ) : null}

        {hasNoLeaveTypes ? (
          <p className="md:col-span-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
            Leave application is unavailable until an ADMIN configures an active leave policy.
          </p>
        ) : null}

        {isAssigneeSelectionBlocked ? (
          <p className="md:col-span-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
            {role === 'EMPLOYEE'
              ? 'No HR approvers are available in this tenant yet.'
              : 'No ADMIN approvers are available for your role in this tenant.'}
          </p>
        ) : null}

        {submitError ? (
          <p className="md:col-span-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {submitError}
          </p>
        ) : null}

        <div className="md:col-span-4">
          <button
            type="submit"
            disabled={isSubmitDisabled}
            className="w-full rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? 'Submitting...' : isMetaLoading ? 'Loading policies...' : 'Apply Leave'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ApplyLeaveForm;

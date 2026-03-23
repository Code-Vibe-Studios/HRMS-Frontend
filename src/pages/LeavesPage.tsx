import { useEffect, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';

import { useAuthStore } from '../auth/authStore';
import Table from '../components/Table';
import { applyLeave, getLeaves, updateLeaveStatus } from '../services/leaveService';
import { getUsers } from '../services/userService';
import type { LeaveRequest, UpdateLeaveStatusPayload, User } from '../types';
import { formatDate } from '../utils/date';
import { getErrorMessage } from '../utils/error';

const applyLeaveSchema = z
  .object({
    fromDate: z.string().min(1, 'From date is required.'),
    toDate: z.string().min(1, 'To date is required.'),
    assignedToUserId: z.string().min(1, 'Assignee is required.'),
  })
  .refine((value) => new Date(value.toDate) >= new Date(value.fromDate), {
    path: ['toDate'],
    message: 'To date must be on or after from date.',
  });

type ApplyLeaveFormValues = z.infer<typeof applyLeaveSchema>;

const getDisplayUserId = (user: User) => user.id;

const LeavesPage = () => {
  const queryClient = useQueryClient();
  const role = useAuthStore((state) => state.role);
  const userId = useAuthStore((state) => state.userId);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ApplyLeaveFormValues>({
    resolver: zodResolver(applyLeaveSchema),
    defaultValues: {
      fromDate: '',
      toDate: '',
      assignedToUserId: '',
    },
  });

  const leavesQuery = useQuery({
    queryKey: ['leaves'],
    queryFn: getLeaves,
  });

  const assigneesQuery = useQuery({
    queryKey: ['leave-assignees'],
    queryFn: getUsers,
  });

  useEffect(() => {
    if (leavesQuery.error) {
      toast.error(getErrorMessage(leavesQuery.error));
    }
  }, [leavesQuery.error]);

  useEffect(() => {
    if (assigneesQuery.error) {
      toast.error(getErrorMessage(assigneesQuery.error));
    }
  }, [assigneesQuery.error]);

  const applyLeaveMutation = useMutation({
    mutationFn: applyLeave,
    onSuccess: () => {
      toast.success('Leave applied successfully.');
      reset({ fromDate: '', toDate: '', assignedToUserId: '' });
      queryClient.invalidateQueries({ queryKey: ['leaves'] });
    },
    onError: (error) => {
      const message = getErrorMessage(error);
      setError('root', { message });
      toast.error(message);
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({
      leaveId,
      payload,
    }: {
      leaveId: string;
      payload: UpdateLeaveStatusPayload;
    }) => updateLeaveStatus(leaveId, payload),
    onSuccess: () => {
      toast.success('Leave status updated.');
      queryClient.invalidateQueries({ queryKey: ['leaves'] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const leaves = useMemo(() => leavesQuery.data ?? [], [leavesQuery.data]);
  const assignees = useMemo(() => assigneesQuery.data ?? [], [assigneesQuery.data]);
  const canApplyLeave = role === 'EMPLOYEE' || role === 'HR';

  const assignableUsers = useMemo(() => {
    if (!canApplyLeave || !userId) {
      return [];
    }

    return assignees.filter((candidate) => {
      if (candidate.id === userId) {
        return false;
      }

      if (role === 'EMPLOYEE') {
        return candidate.role === 'HR';
      }

      return candidate.role === 'ADMIN';
    });
  }, [assignees, canApplyLeave, role, userId]);

  const assigneeMap = useMemo(
    () =>
      new Map(
        assignees.map((assignee) => [
          getDisplayUserId(assignee),
          `${assignee.id} • ${assignee.email}`,
        ]),
      ),
    [assignees],
  );

  const visibleLeaves = useMemo(() => {
    if (!role || !userId) {
      return [];
    }

    if (role === 'EMPLOYEE') {
      return leaves.filter((leave) => leave.userId === userId);
    }

    if (role === 'HR') {
      return leaves.filter(
        (leave) => leave.userId === userId || leave.assignedToUserId === userId,
      );
    }

    if (role === 'ADMIN') {
      return leaves.filter((leave) => leave.assignedToUserId === userId);
    }

    return [];
  }, [leaves, role, userId]);

  const onApplyLeave = (values: ApplyLeaveFormValues) => {
    applyLeaveMutation.mutate(values);
  };

  const onUpdateStatus = (
    leave: LeaveRequest,
    status: UpdateLeaveStatusPayload['status'],
  ) => {
    statusMutation.mutate({
      leaveId: leave.id,
      payload: { status },
    });
  };

  const canReview = (leave: LeaveRequest) =>
    leave.assignedToUserId === userId && leave.status === 'PENDING';

  const statusClassMap: Record<LeaveRequest['status'], string> = {
    PENDING: 'bg-amber-100 text-amber-800',
    APPROVED: 'bg-emerald-100 text-emerald-800',
    REJECTED: 'bg-rose-100 text-rose-800',
  };

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Leave Management</h2>
        <p className="mt-1 text-sm text-slate-600">
          Apply leaves and handle approvals based on role scope.
        </p>
      </div>

      {canApplyLeave ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900">Apply Leave</h3>

          <form className="mt-4 grid gap-4 md:grid-cols-3" onSubmit={handleSubmit(onApplyLeave)}>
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
                Assign To
              </label>
              <select id="assignedToUserId" {...register('assignedToUserId')}>
                <option value="">Select approver</option>
                {assignableUsers.map((assignee) => (
                  <option
                    key={getDisplayUserId(assignee)}
                    value={getDisplayUserId(assignee)}
                  >
                    {assignee.id} - {assignee.email}
                  </option>
                ))}
              </select>
              {errors.assignedToUserId ? (
                <p className="mt-1 text-xs text-rose-600">{errors.assignedToUserId.message}</p>
              ) : null}
            </div>

            {errors.root?.message ? (
              <p className="md:col-span-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {errors.root.message}
              </p>
            ) : null}

            {!assignableUsers.length ? (
              <p className="md:col-span-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
                No valid approvers available for your role in this tenant.
              </p>
            ) : null}

            <div className="md:col-span-3">
              <button
                type="submit"
                disabled={applyLeaveMutation.isPending || !assignableUsers.length}
                className="w-full rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {applyLeaveMutation.isPending ? 'Submitting...' : 'Apply Leave'}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 shadow-sm">
          Leave application is available only for EMPLOYEE and HR roles.
        </div>
      )}

      {leavesQuery.isLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600 shadow-sm">
          Loading leaves...
        </div>
      ) : (
        <Table
          data={visibleLeaves}
          rowKey={(leave) => leave.id}
          emptyMessage="No leave requests in your scope."
          columns={[
            {
              key: 'userId',
              header: 'User ID',
              render: (leave) => (
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                  {leave.userId}
                </span>
              ),
            },
            {
              key: 'fromDate',
              header: 'From',
              render: (leave) => formatDate(leave.fromDate),
            },
            {
              key: 'toDate',
              header: 'To',
              render: (leave) => formatDate(leave.toDate),
            },
            {
              key: 'status',
              header: 'Status',
              render: (leave) => (
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClassMap[leave.status]}`}
                >
                  {leave.status}
                </span>
              ),
            },
            {
              key: 'assignedTo',
              header: 'Assigned To',
              render: (leave) => assigneeMap.get(leave.assignedToUserId) || 'Unknown User',
            },
            {
              key: 'actions',
              header: 'Actions',
              render: (leave) =>
                canReview(leave) ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={statusMutation.isPending}
                      onClick={() => onUpdateStatus(leave, 'APPROVED')}
                      className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-70"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={statusMutation.isPending}
                      onClick={() => onUpdateStatus(leave, 'REJECTED')}
                      className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-70"
                    >
                      Reject
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">No action</span>
                ),
            },
          ]}
        />
      )}
    </section>
  );
};

export default LeavesPage;

import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import ApplyLeaveForm from '../components/ApplyLeaveForm';
import LeaveBalance from '../components/LeaveBalance';
import LeaveTypeConfig from '../components/LeaveTypeConfig';
import Table from '../components/Table';
import { useAuthStore } from '../auth/authStore';
import {
  applyLeave,
  createLeaveType,
  getLeaveBalance,
  getLeaves,
  getLeaveTypes,
  recalculateLeaveBalances,
  updateLeaveStatus,
  updateLeaveType,
} from '../services/leaveService';
import { getHrUsers, getUsers } from '../services/userService';
import type {
  ApplyLeavePayload,
  CreateLeaveTypePayload,
  LeaveBalance as LeaveBalanceItem,
  LeaveRequest,
  UpdateLeaveStatusPayload,
  UpdateLeaveTypePayload,
} from '../types';
import { formatDate } from '../utils/date';
import { getErrorMessage } from '../utils/error';

const normalizeLeaveLabel = (value: string | null | undefined) =>
  (value ?? '').trim().toLowerCase();

const LeavesPage = () => {
  const queryClient = useQueryClient();
  const role = useAuthStore((state) => state.role);
  const userId = useAuthStore((state) => state.userId);

  const canConfigureLeaveTypes = role === 'ADMIN';
  const canViewBalance = role === 'EMPLOYEE' || role === 'HR';
  const canApplyLeave = role === 'EMPLOYEE' || role === 'HR';

  const leavesQuery = useQuery({
    queryKey: ['leaves'],
    queryFn: getLeaves,
  });

  const leaveTypesQuery = useQuery({
    queryKey: ['leave-types'],
    queryFn: getLeaveTypes,
  });

  const balanceQuery = useQuery({
    queryKey: ['leave-balance'],
    queryFn: getLeaveBalance,
    enabled: canViewBalance,
  });

  const hrAssigneesQuery = useQuery({
    queryKey: ['leave-assignees', 'hr'],
    queryFn: getHrUsers,
    enabled: role === 'EMPLOYEE',
  });

  const tenantUsersQuery = useQuery({
    queryKey: ['leave-assignees', 'tenant-users'],
    queryFn: getUsers,
    enabled: role === 'HR' || role === 'ADMIN',
  });

  useEffect(() => {
    if (leavesQuery.error) {
      toast.error(getErrorMessage(leavesQuery.error));
    }
  }, [leavesQuery.error]);

  useEffect(() => {
    if (leaveTypesQuery.error) {
      toast.error(getErrorMessage(leaveTypesQuery.error));
    }
  }, [leaveTypesQuery.error]);

  useEffect(() => {
    if (balanceQuery.error) {
      toast.error(getErrorMessage(balanceQuery.error));
    }
  }, [balanceQuery.error]);

  useEffect(() => {
    if (hrAssigneesQuery.error) {
      toast.error(getErrorMessage(hrAssigneesQuery.error));
    }
  }, [hrAssigneesQuery.error]);

  useEffect(() => {
    if (tenantUsersQuery.error) {
      toast.error(getErrorMessage(tenantUsersQuery.error));
    }
  }, [tenantUsersQuery.error]);

  const createLeaveTypeMutation = useMutation({
    mutationFn: async (payload: CreateLeaveTypePayload) => {
      const leaveType = await createLeaveType(payload);
      await recalculateLeaveBalances();
      return leaveType;
    },
    onSuccess: () => {
      toast.success('Leave type created successfully.');
      queryClient.invalidateQueries({ queryKey: ['leave-types'] });
      queryClient.invalidateQueries({ queryKey: ['leave-balance'] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const updateLeaveTypeMutation = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateLeaveTypePayload;
    }) => {
      const leaveType = await updateLeaveType(id, payload);
      await recalculateLeaveBalances();
      return leaveType;
    },
    onSuccess: () => {
      toast.success('Leave type updated successfully.');
      queryClient.invalidateQueries({ queryKey: ['leave-types'] });
      queryClient.invalidateQueries({ queryKey: ['leave-balance'] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const applyLeaveMutation = useMutation({
    mutationFn: (payload: ApplyLeavePayload) => applyLeave(payload),
    onSuccess: () => {
      toast.success('Leave applied successfully.');
      queryClient.invalidateQueries({ queryKey: ['leaves'] });
      queryClient.invalidateQueries({ queryKey: ['leave-balance'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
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
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['leave-balance'] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const allLeaveTypes = leaveTypesQuery.data ?? [];
  const activeLeaveTypes = allLeaveTypes.filter((leaveType) => leaveType.isActive);
  const leaveBalances = balanceQuery.data ?? [];
  const hrAssignees = hrAssigneesQuery.data ?? [];
  const tenantUsers = tenantUsersQuery.data ?? [];
  const leaves = leavesQuery.data ?? [];

  const assignableUsers =
    role === 'EMPLOYEE'
      ? hrAssignees.filter((candidate) => candidate.id !== userId)
      : role === 'HR' && userId
        ? tenantUsers.filter((candidate) => candidate.id !== userId && candidate.role === 'ADMIN')
        : [];

  const assigneeDirectory = [...hrAssignees, ...tenantUsers].reduce<
    Map<string, string>
  >((map, assignee) => {
    if (!map.has(assignee.id)) {
      const label = assignee.name?.trim()
        ? `${assignee.name} (${assignee.id})`
        : `${assignee.id} • ${assignee.email}`;
      map.set(assignee.id, label);
    }

    return map;
  }, new Map());

  const leaveTypeMap = new Map(allLeaveTypes.map((leaveType) => [leaveType.id, leaveType.name]));
  const mergedLeaveBalances = activeLeaveTypes.reduce<LeaveBalanceItem[]>((acc, leaveType) => {
    const matchingBalance =
      leaveBalances.find(
        (balance) =>
          balance.leaveTypeId === leaveType.id ||
          normalizeLeaveLabel(balance.leaveTypeName) ===
            normalizeLeaveLabel(leaveType.name) ||
          normalizeLeaveLabel(balance.leaveType) === normalizeLeaveLabel(leaveType.name),
      ) ?? null;

    acc.push({
      leaveTypeId: leaveType.id,
      leaveTypeName: leaveType.name,
      leaveType: leaveType.name,
      total: matchingBalance?.total ?? 0,
      used: matchingBalance?.used ?? 0,
      remaining: matchingBalance?.remaining ?? 0,
    });

    return acc;
  }, []);

  leaveBalances.forEach((balance) => {
    const balanceKey =
      balance.leaveTypeId ||
      normalizeLeaveLabel(balance.leaveTypeName) ||
      normalizeLeaveLabel(balance.leaveType);

    const alreadyIncluded = mergedLeaveBalances.some((item) => {
      const itemKey =
        item.leaveTypeId ||
        normalizeLeaveLabel(item.leaveTypeName) ||
        normalizeLeaveLabel(item.leaveType);
      return itemKey === balanceKey;
    });

    if (!alreadyIncluded) {
      mergedLeaveBalances.push(balance);
    }
  });

  let visibleLeaves: LeaveRequest[] = [];
  if (role && userId) {
    if (role === 'EMPLOYEE') {
      visibleLeaves = leaves.filter((leave) => leave.userId === userId);
    } else if (role === 'HR') {
      visibleLeaves = leaves.filter(
        (leave) => leave.userId === userId || leave.assignedToUserId === userId,
      );
    } else if (role === 'ADMIN') {
      visibleLeaves = leaves.filter((leave) => leave.assignedToUserId === userId);
    }
  }

  const handleCreateLeaveType = async (payload: CreateLeaveTypePayload) => {
    await createLeaveTypeMutation.mutateAsync(payload);
  };

  const handleUpdateLeaveType = async (
    id: string,
    payload: UpdateLeaveTypePayload,
  ) => {
    await updateLeaveTypeMutation.mutateAsync({ id, payload });
  };

  const handleApplyLeave = async (payload: ApplyLeavePayload) => {
    await applyLeaveMutation.mutateAsync(payload);
  };

  const handleUpdateStatus = (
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

  const createLeaveTypeError = createLeaveTypeMutation.error
    ? getErrorMessage(createLeaveTypeMutation.error)
    : null;
  const updateLeaveTypeError = updateLeaveTypeMutation.error
    ? getErrorMessage(updateLeaveTypeMutation.error)
    : null;
  const applyLeaveError = applyLeaveMutation.error
    ? getErrorMessage(applyLeaveMutation.error)
    : null;

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Leave Management</h2>
        <p className="mt-1 text-sm text-slate-600">
          Manage leave policy, review balances, and handle leave requests with tenant-aware
          configuration.
        </p>
      </div>

      {canConfigureLeaveTypes ? (
        <LeaveTypeConfig
          leaveTypes={allLeaveTypes}
          isLoading={leaveTypesQuery.isLoading}
          isCreating={createLeaveTypeMutation.isPending}
          isUpdating={updateLeaveTypeMutation.isPending}
          createError={createLeaveTypeError}
          updateError={updateLeaveTypeError}
          onCreate={handleCreateLeaveType}
          onUpdate={handleUpdateLeaveType}
        />
      ) : null}

      {canViewBalance ? (
        <LeaveBalance balances={mergedLeaveBalances} isLoading={balanceQuery.isLoading} />
      ) : null}

      {canApplyLeave ? (
        <ApplyLeaveForm
          role={role!}
          leaveTypes={activeLeaveTypes}
          balances={mergedLeaveBalances}
          assignableUsers={assignableUsers}
          isMetaLoading={
            leaveTypesQuery.isLoading ||
            (canViewBalance && balanceQuery.isLoading) ||
            (role === 'EMPLOYEE' && hrAssigneesQuery.isLoading) ||
            (role === 'HR' && tenantUsersQuery.isLoading)
          }
          isSubmitting={applyLeaveMutation.isPending}
          submitError={applyLeaveError}
          onSubmit={handleApplyLeave}
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 shadow-sm">
          Leave balance and leave application are shown only for HR and EMPLOYEE roles.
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
              render: (leave) => leave.userId,
            },
            {
              key: 'leaveType',
              header: 'Leave Type',
              render: (leave) =>
                leave.leaveTypeName ||
                (leave.leaveTypeId ? leaveTypeMap.get(leave.leaveTypeId) : null) ||
                'N/A',
            },
            {
              key: 'fromDate',
              header: 'From Date',
              render: (leave) => formatDate(leave.fromDate),
            },
            {
              key: 'toDate',
              header: 'To Date',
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
              key: 'assignedToUserId',
              header: 'Assigned To',
              render: (leave) =>
                assigneeDirectory.get(leave.assignedToUserId) || leave.assignedToUserId,
            },
            {
              key: 'actions',
              header: 'Actions',
              render: (leave) =>
                canReview(leave) ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(leave, 'APPROVED')}
                      disabled={statusMutation.isPending}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(leave, 'REJECTED')}
                      disabled={statusMutation.isPending}
                      className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      Reject
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">No actions</span>
                ),
            },
          ]}
        />
      )}
    </section>
  );
};

export default LeavesPage;

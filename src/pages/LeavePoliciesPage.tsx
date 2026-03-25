import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import LeavePolicyForm from '../components/LeavePolicyForm';
import { useAuthStore } from '../auth/authStore';
import { getLeaveTypes } from '../services/leaveService';
import {
  createLeavePolicy,
  getLeavePolicies,
  getLeavePoliciesQueryKey,
  updateLeavePolicy,
} from '../services/leavePolicyService';
import type { CreateLeavePolicyPayload, LeavePolicy, LeaveType } from '../types';
import { getErrorMessage } from '../utils/error';

interface SaveLeavePolicyVariables {
  leaveType: LeaveType;
  existingPolicy?: LeavePolicy;
  payload: CreateLeavePolicyPayload;
}

const LeavePoliciesPage = () => {
  const queryClient = useQueryClient();
  const tenantCode = useAuthStore((state) => state.tenantCode);
  const databaseName = useAuthStore((state) => state.databaseName);

  const leavePoliciesQueryKey = getLeavePoliciesQueryKey({
    tenantCode,
    databaseName,
  });
  const leaveTypesQueryKey = [
    'leave-types',
    tenantCode ?? 'no-tenant',
    databaseName ?? 'no-db',
  ] as const;

  const leaveTypesQuery = useQuery({
    queryKey: leaveTypesQueryKey,
    queryFn: getLeaveTypes,
  });

  const leavePoliciesQuery = useQuery({
    queryKey: leavePoliciesQueryKey,
    queryFn: getLeavePolicies,
  });

  useEffect(() => {
    if (leaveTypesQuery.error) {
      toast.error(getErrorMessage(leaveTypesQuery.error));
    }
  }, [leaveTypesQuery.error]);

  useEffect(() => {
    if (leavePoliciesQuery.error) {
      toast.error(getErrorMessage(leavePoliciesQuery.error));
    }
  }, [leavePoliciesQuery.error]);

  const savePolicyMutation = useMutation({
    mutationFn: async ({
      existingPolicy,
      payload,
    }: SaveLeavePolicyVariables) => {
      if (existingPolicy?.id) {
        return updateLeavePolicy(existingPolicy.id, payload);
      }

      return createLeavePolicy(payload);
    },
    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: leavePoliciesQueryKey }),
        queryClient.invalidateQueries({ queryKey: ['leave-balance'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard', 'leave-balance'] }),
      ]);

      queryClient.removeQueries({ queryKey: ['leave-balance'], type: 'inactive' });
      queryClient.removeQueries({
        queryKey: ['dashboard', 'leave-balance'],
        type: 'inactive',
      });

      await Promise.all([
        queryClient.refetchQueries({ queryKey: ['leave-balance'], type: 'active' }),
        queryClient.refetchQueries({
          queryKey: ['dashboard', 'leave-balance'],
          type: 'active',
        }),
      ]);

      toast.success(
        variables.existingPolicy?.id
          ? 'Leave policy updated and balances recalculated'
          : `${variables.leaveType.name} policy saved successfully.`,
      );
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const leaveTypes = leaveTypesQuery.data ?? [];
  const leavePolicies = leavePoliciesQuery.data ?? [];
  const policyByLeaveTypeId = new Map(
    leavePolicies.map((policy) => [policy.leaveTypeId, policy]),
  );

  const handleSavePolicy = async (
    leaveType: LeaveType,
    payload: CreateLeavePolicyPayload,
  ) => {
    await savePolicyMutation.mutateAsync({
      leaveType,
      existingPolicy: policyByLeaveTypeId.get(leaveType.id),
      payload,
    });
  };

  if (leaveTypesQuery.isLoading || leavePoliciesQuery.isLoading) {
    return (
      <section className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Leave Policies</h2>
          <p className="mt-1 text-sm text-slate-600">
            Configure accrual and balance rules for each leave type.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 shadow-sm">
          Loading leave policies...
        </div>
      </section>
    );
  }

  if (leaveTypesQuery.isError || leavePoliciesQuery.isError) {
    return (
      <section className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Leave Policies</h2>
          <p className="mt-1 text-sm text-slate-600">
            Configure accrual and balance rules for each leave type.
          </p>
        </div>

        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 shadow-sm">
          We couldn&apos;t load the leave policy configuration right now. Please try again.
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Leave Policies</h2>
        <p className="mt-1 text-sm text-slate-600">
          Configure accrual and balance rules for each leave type.
        </p>
      </div>

      {leaveTypes.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 shadow-sm">
          No leave types are available yet. Create leave types first, then add policies here.
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {leaveTypes.map((leaveType) => (
            <LeavePolicyForm
              key={leaveType.id}
              leaveType={leaveType}
              policy={policyByLeaveTypeId.get(leaveType.id)}
              isSaving={
                savePolicyMutation.isPending &&
                savePolicyMutation.variables?.leaveType.id === leaveType.id
              }
              onSave={(payload) => handleSavePolicy(leaveType, payload)}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export default LeavePoliciesPage;

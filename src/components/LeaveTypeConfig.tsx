import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import type {
  CreateLeaveTypePayload,
  LeaveType,
  UpdateLeaveTypePayload,
} from '../types';
import Modal from './Modal';
import Table from './Table';

const leaveTypeSchema = z.object({
  name: z.string().trim().min(2, 'Name is required.'),
  annualLimit: z.coerce
    .number()
    .int('Annual limit must be a whole number.')
    .min(1, 'Annual limit must be at least 1.'),
  isActive: z.boolean(),
});

type LeaveTypeFormValues = z.output<typeof leaveTypeSchema>;
type LeaveTypeFormInput = z.input<typeof leaveTypeSchema>;

interface LeaveTypeConfigProps {
  leaveTypes: LeaveType[];
  isLoading: boolean;
  isCreating: boolean;
  isUpdating: boolean;
  createError?: string | null;
  updateError?: string | null;
  onCreate: (payload: CreateLeaveTypePayload) => Promise<void>;
  onUpdate: (id: string, payload: UpdateLeaveTypePayload) => Promise<void>;
}

const defaultFormValues: LeaveTypeFormInput = {
  name: '',
  annualLimit: 12,
  isActive: true,
};

const LeaveTypeConfig = ({
  leaveTypes,
  isLoading,
  isCreating,
  isUpdating,
  createError,
  updateError,
  onCreate,
  onUpdate,
}: LeaveTypeConfigProps) => {
  const [editingLeaveType, setEditingLeaveType] = useState<LeaveType | null>(null);

  const createForm = useForm<LeaveTypeFormInput, undefined, LeaveTypeFormValues>({
    resolver: zodResolver(leaveTypeSchema),
    defaultValues: defaultFormValues,
  });

  const editForm = useForm<LeaveTypeFormInput, undefined, LeaveTypeFormValues>({
    resolver: zodResolver(leaveTypeSchema),
    defaultValues: defaultFormValues,
  });

  useEffect(() => {
    if (!editingLeaveType) {
      return;
    }

    editForm.reset({
      name: editingLeaveType.name,
      annualLimit: editingLeaveType.annualLimit,
      isActive: editingLeaveType.isActive,
    });
  }, [editForm, editingLeaveType]);

  const handleCreateSubmit = async (values: LeaveTypeFormValues) => {
    try {
      await onCreate({
        name: values.name.trim(),
        annualLimit: values.annualLimit,
        isActive: true,
      });
      createForm.reset(defaultFormValues);
    } catch {
      return;
    }
  };

  const handleEditSubmit = async (values: LeaveTypeFormValues) => {
    if (!editingLeaveType) {
      return;
    }

    try {
      await onUpdate(editingLeaveType.id, {
        name: values.name.trim(),
        annualLimit: values.annualLimit,
        isActive: values.isActive,
      });
      setEditingLeaveType(null);
      editForm.reset(defaultFormValues);
    } catch {
      return;
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Leave Types</h3>
          <p className="mt-1 text-sm text-slate-600">
            Configure tenant-specific leave categories and annual limits.
          </p>
        </div>

        <form
          className="grid w-full gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 lg:max-w-xl lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)_auto]"
          onSubmit={createForm.handleSubmit(handleCreateSubmit)}
        >
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="leave-type-name">
              Name
            </label>
            <input id="leave-type-name" type="text" {...createForm.register('name')} />
            {createForm.formState.errors.name ? (
              <p className="mt-1 text-xs text-rose-600">
                {createForm.formState.errors.name.message}
              </p>
            ) : null}
          </div>

          <div>
            <label
              className="mb-1 block text-sm font-medium text-slate-700"
              htmlFor="leave-type-limit"
            >
              Annual Limit
            </label>
            <input
              id="leave-type-limit"
              type="number"
              min="1"
              {...createForm.register('annualLimit')}
            />
            {createForm.formState.errors.annualLimit ? (
              <p className="mt-1 text-xs text-rose-600">
                {createForm.formState.errors.annualLimit.message}
              </p>
            ) : null}
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={isCreating}
              className="w-full rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isCreating ? 'Creating...' : 'Create'}
            </button>
          </div>

          {createError ? (
            <p className="lg:col-span-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {createError}
            </p>
          ) : null}
        </form>
      </div>

      <div className="mt-6">
        {isLoading ? (
          <p className="rounded-xl border border-slate-200 p-4 text-sm text-slate-600">
            Loading leave types...
          </p>
        ) : (
          <Table
            data={leaveTypes}
            rowKey={(leaveType) => leaveType.id}
            emptyMessage="No leave types configured yet."
            columns={[
              {
                key: 'name',
                header: 'Name',
                render: (leaveType) => leaveType.name,
              },
              {
                key: 'annualLimit',
                header: 'Annual Limit',
                render: (leaveType) => leaveType.annualLimit,
              },
              {
                key: 'status',
                header: 'Status',
                render: (leaveType) => (
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      leaveType.isActive
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {leaveType.isActive ? 'Active' : 'Inactive'}
                  </span>
                ),
              },
              {
                key: 'actions',
                header: 'Actions',
                render: (leaveType) => (
                  <button
                    type="button"
                    onClick={() => setEditingLeaveType(leaveType)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Edit
                  </button>
                ),
              },
            ]}
          />
        )}
      </div>

      <Modal
        title={editingLeaveType ? `Edit ${editingLeaveType.name}` : 'Edit Leave Type'}
        isOpen={Boolean(editingLeaveType)}
        onClose={() => setEditingLeaveType(null)}
      >
        <form className="space-y-4" onSubmit={editForm.handleSubmit(handleEditSubmit)}>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="edit-leave-name">
              Name
            </label>
            <input id="edit-leave-name" type="text" {...editForm.register('name')} />
            {editForm.formState.errors.name ? (
              <p className="mt-1 text-xs text-rose-600">
                {editForm.formState.errors.name.message}
              </p>
            ) : null}
          </div>

          <div>
            <label
              className="mb-1 block text-sm font-medium text-slate-700"
              htmlFor="edit-leave-limit"
            >
              Annual Limit
            </label>
            <input
              id="edit-leave-limit"
              type="number"
              min="1"
              {...editForm.register('annualLimit')}
            />
            {editForm.formState.errors.annualLimit ? (
              <p className="mt-1 text-xs text-rose-600">
                {editForm.formState.errors.annualLimit.message}
              </p>
            ) : null}
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" className="h-4 w-4" {...editForm.register('isActive')} />
            Keep this leave type active
          </label>

          {updateError ? (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {updateError}
            </p>
          ) : null}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => setEditingLeaveType(null)}
              className="w-1/2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isUpdating}
              className="w-1/2 rounded-lg bg-teal-600 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isUpdating ? 'Saving...' : 'Update'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default LeaveTypeConfig;

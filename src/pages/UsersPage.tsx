import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';

import { useAuthStore } from '../auth/authStore';
import Modal from '../components/Modal';
import Table from '../components/Table';
import {
  createUser,
  deleteUser,
  expireUserPassword,
  getUsers,
  updateUser,
} from '../services/userService';
import type { ApiErrorResponse, CreateUserPayload, Role, UpdateUserPayload, User } from '../types';
import { formatDate, getLocalDateInputValue } from '../utils/date';
import { getErrorMessage } from '../utils/error';
import { canEditUserRole, getManageableRoles } from '../utils/role';
import { getUserPrimaryLabel } from '../utils/user';

const formRoleSchema = z.enum(['ADMIN', 'HR', 'EMPLOYEE']);
const isPastOrPresentDate = (value: string) => !value || value <= getLocalDateInputValue();
const passwordStrengthPattern =
  /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

const createUserSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required.'),
  email: z.string().email('Enter a valid email address.'),
  password: z
    .string()
    .trim()
    .refine(
      (value) => !value || passwordStrengthPattern.test(value),
      'If provided, password must have at least 8 characters, 1 uppercase letter, 1 number, and 1 special character.',
    ),
  role: formRoleSchema,
  joiningDate: z
    .string()
    .optional()
    .refine((value) => isPastOrPresentDate(value ?? ''), 'Joining date cannot be in the future.'),
  designation: z.string().min(2, 'Designation is required.'),
});

const editUserSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required.'),
  role: formRoleSchema,
  designation: z.string().min(2, 'Designation is required.'),
});

type CreateUserFormValues = z.infer<typeof createUserSchema>;
type EditUserFormValues = z.infer<typeof editUserSchema>;

const roleOptions: Exclude<Role, 'SUPER_ADMIN'>[] = ['ADMIN', 'HR', 'EMPLOYEE'];

const getUserApiIdentifier = (user: User) => user.id;

const getDeleteUserErrorMessage = (error: unknown) => {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    if (error.response?.status === 403) {
      return 'Not authorized';
    }

    if (error.response?.status === 404) {
      return 'User not found';
    }
  }

  return getErrorMessage(error);
};

const logDeleteUserError = (error: unknown) => {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    console.error('Delete user request failed', {
      method: error.config?.method,
      url: error.config?.url,
      baseURL: error.config?.baseURL,
      status: error.response?.status,
      data: error.response?.data,
    });
    return;
  }

  console.error('Delete user request failed', error);
};

const UsersPage = () => {
  const queryClient = useQueryClient();
  const currentRole = useAuthStore((state) => state.role);
  const currentUserId = useAuthStore((state) => state.userId);
  const manageableRoles = useMemo(() => getManageableRoles(currentRole), [currentRole]);
  const canEditUsers = canEditUserRole(currentRole);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [userPendingDelete, setUserPendingDelete] = useState<User | null>(null);
  const [expiredPasswordState, setExpiredPasswordState] = useState<{
    label: string;
    password: string;
  } | null>(null);

  const usersQuery = useQuery({
    queryKey: ['users'],
    queryFn: getUsers,
  });

  useEffect(() => {
    if (usersQuery.error) {
      toast.error(getErrorMessage(usersQuery.error));
    }
  }, [usersQuery.error]);

  const createForm = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      role: 'EMPLOYEE',
      joiningDate: '',
      designation: '',
    },
  });

  const editForm = useForm<EditUserFormValues>({
    resolver: zodResolver(editUserSchema),
    defaultValues: {
      fullName: '',
      role: 'EMPLOYEE',
      designation: '',
    },
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreateUserPayload) => createUser(payload),
    onSuccess: () => {
      toast.success('User created successfully. Credentials email will be sent asynchronously.');
      createForm.reset();
      setCreateModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (error) => {
      const message = getErrorMessage(error);
      createForm.setError('root', { message });
      toast.error(message);
    },
  });

  const editMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateUserPayload }) =>
      updateUser(id, payload),
    onSuccess: () => {
      toast.success('User updated successfully.');
      setEditingUser(null);
      editForm.reset();
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (error) => {
      const message = getErrorMessage(error);
      editForm.setError('root', { message });
      toast.error(message);
    },
  });

  const expirePasswordMutation = useMutation({
    mutationFn: (user: User) => expireUserPassword(getUserApiIdentifier(user)),
    onSuccess: (data, user) => {
      const password =
        data.temporaryPassword ?? data.password ?? data.resetPassword ?? 'password';

      toast.success('Password expired successfully.');
      setExpiredPasswordState({
        label: getUserPrimaryLabel(user),
        password,
      });
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteUser(id),
    onSuccess: () => {
      toast.success('User deleted successfully.');
      setUserPendingDelete(null);
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['leave-assignees'] });
    },
    onError: (error) => {
      logDeleteUserError(error);
      toast.error(getDeleteUserErrorMessage(error));
    },
  });

  const onCreateUser = (values: CreateUserFormValues) => {
    if (currentRole === 'HR' && values.role !== 'EMPLOYEE') {
      createForm.setError('role', {
        message: 'HR can create only EMPLOYEE users.',
      });
      return;
    }

    createMutation.mutate({
      ...values,
      fullName: values.fullName.trim(),
      password: values.password.trim() ? values.password.trim() : undefined,
      joiningDate: values.joiningDate?.trim() ? values.joiningDate : undefined,
    });
  };

  const onEditUser = (values: EditUserFormValues) => {
    if (!editingUser || !canEditUsers) {
      return;
    }

    const targetId = getUserApiIdentifier(editingUser);
    if (!targetId) {
      toast.error('Unable to identify selected user.');
      return;
    }

    editMutation.mutate({
      id: targetId,
      payload: {
        fullName: values.fullName.trim(),
        role: values.role,
        designation: values.designation,
      },
    });
  };

  const openEditModal = (user: User) => {
    if (!canEditUsers || user.role === 'SUPER_ADMIN') {
      return;
    }

    setEditingUser(user);
    editForm.reset({
      fullName: user.fullName ?? user.name ?? '',
      role: user.role,
      designation: user.designation,
    });
  };

  const handleExpirePassword = (user: User) => {
    if (!canEditUsers) {
      return;
    }

    const targetId = getUserApiIdentifier(user);
    if (!targetId) {
      toast.error('Unable to identify selected user.');
      return;
    }

    expirePasswordMutation.mutate(user);
  };

  const openDeleteModal = (user: User) => {
    if (!canEditUsers || user.role === 'SUPER_ADMIN' || user.id === currentUserId) {
      return;
    }

    deleteMutation.reset();
    setUserPendingDelete(user);
  };

  const closeDeleteModal = () => {
    if (deleteMutation.isPending) {
      return;
    }

    deleteMutation.reset();
    setUserPendingDelete(null);
  };

  const handleDeleteUser = () => {
    if (!userPendingDelete) {
      return;
    }

    const targetId = getUserApiIdentifier(userPendingDelete);
    if (!targetId) {
      toast.error('Unable to identify selected user.');
      return;
    }

    deleteMutation.mutate(targetId);
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Users</h2>
          <p className="mt-1 text-sm text-slate-600">
            Manage users, roles, and designations.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            createForm.reset();
            setCreateModalOpen(true);
          }}
          className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-teal-700"
        >
          Create User
        </button>
      </div>

      {usersQuery.isLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600 shadow-sm">
          Loading users...
        </div>
      ) : (
        <Table
          data={usersQuery.data || []}
          rowKey={(user) => getUserApiIdentifier(user) || user.email}
          emptyMessage="No users found."
          columns={[
            {
              key: 'fullName',
              header: 'Full Name',
              render: (user) => (
                <div>
                  <p className="font-medium text-slate-900">{getUserPrimaryLabel(user)}</p>
                  <p className="text-xs text-slate-500">{user.id}</p>
                </div>
              ),
            },
            {
              key: 'email',
              header: 'Email',
              render: (user) => <p className="font-medium text-slate-900">{user.email}</p>,
            },
            {
              key: 'role',
              header: 'Role',
              render: (user) => (
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                  {user.role}
                </span>
              ),
            },
            {
              key: 'designation',
              header: 'Designation',
              render: (user) => user.designation,
            },
            {
              key: 'joiningDate',
              header: 'Joining Date',
              render: (user) => (user.joiningDate ? formatDate(user.joiningDate) : '--'),
            },
            {
              key: 'actions',
              header: 'Actions',
              render: (user) => {
                const isDeleteVisible =
                  canEditUsers && user.role !== 'SUPER_ADMIN' && user.id !== currentUserId;
                const isDeletingUser =
                  deleteMutation.isPending && deleteMutation.variables === user.id;

                return canEditUsers && user.role !== 'SUPER_ADMIN' ? (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(user)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExpirePassword(user)}
                      disabled={
                        expirePasswordMutation.isPending &&
                        expirePasswordMutation.variables?.id === user.id
                      }
                      className="rounded-lg bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {expirePasswordMutation.isPending &&
                      expirePasswordMutation.variables?.id === user.id
                        ? 'Expiring...'
                        : 'Expire Password'}
                    </button>
                    {isDeleteVisible ? (
                      <button
                        type="button"
                        onClick={() => openDeleteModal(user)}
                        disabled={isDeletingUser}
                        className="rounded-lg bg-rose-100 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-200 disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        {isDeletingUser ? 'Deleting...' : 'Delete'}
                      </button>
                    ) : null}
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">Not allowed</span>
                );
              },
            },
          ]}
        />
      )}

      <Modal title="Create User" isOpen={createModalOpen} onClose={() => setCreateModalOpen(false)}>
        <form className="space-y-4" onSubmit={createForm.handleSubmit(onCreateUser)}>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="create-fullName">
              Full Name
            </label>
            <input id="create-fullName" type="text" {...createForm.register('fullName')} />
            {createForm.formState.errors.fullName ? (
              <p className="mt-1 text-xs text-rose-600">
                {createForm.formState.errors.fullName.message}
              </p>
            ) : null}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="create-email">
              Email
            </label>
            <input id="create-email" type="email" {...createForm.register('email')} />
            {createForm.formState.errors.email ? (
              <p className="mt-1 text-xs text-rose-600">
                {createForm.formState.errors.email.message}
              </p>
            ) : null}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="create-password">
              Password (Optional)
            </label>
            <input
              id="create-password"
              type="password"
              {...createForm.register('password')}
            />
            {createForm.formState.errors.password ? (
              <p className="mt-1 text-xs text-rose-600">
                {createForm.formState.errors.password.message}
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-500">
                Leave blank to auto-generate a temporary password. New users will be
                forced to change it on first login.
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="create-role">
              Role
            </label>
            <select id="create-role" {...createForm.register('role')}>
              {roleOptions.map((option) => (
                <option
                  key={option}
                  value={option}
                  disabled={!manageableRoles.includes(option)}
                >
                  {option}
                </option>
              ))}
            </select>
            {createForm.formState.errors.role ? (
              <p className="mt-1 text-xs text-rose-600">
                {createForm.formState.errors.role.message}
              </p>
            ) : null}
          </div>

          <div>
            <label
              className="mb-1 block text-sm font-medium text-slate-700"
              htmlFor="create-joiningDate"
            >
              Joining Date (Optional)
            </label>
            <input
              id="create-joiningDate"
              type="date"
              {...createForm.register('joiningDate')}
            />
            {createForm.formState.errors.joiningDate ? (
              <p className="mt-1 text-xs text-rose-600">
                {createForm.formState.errors.joiningDate.message}
              </p>
            ) : null}
          </div>

          <div>
            <label
              className="mb-1 block text-sm font-medium text-slate-700"
              htmlFor="create-designation"
            >
              Designation
            </label>
            <input
              id="create-designation"
              type="text"
              {...createForm.register('designation')}
            />
            {createForm.formState.errors.designation ? (
              <p className="mt-1 text-xs text-rose-600">
                {createForm.formState.errors.designation.message}
              </p>
            ) : null}
          </div>

          {createForm.formState.errors.root?.message ? (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {createForm.formState.errors.root.message}
            </p>
          ) : null}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => setCreateModalOpen(false)}
              className="w-1/2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="w-1/2 rounded-lg bg-teal-600 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {createMutation.isPending ? 'Saving...' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        title="Edit User"
        isOpen={Boolean(editingUser) && canEditUsers}
        onClose={() => setEditingUser(null)}
      >
        <form className="space-y-4" onSubmit={editForm.handleSubmit(onEditUser)}>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="edit-fullName">
              Full Name
            </label>
            <input id="edit-fullName" type="text" {...editForm.register('fullName')} />
            {editForm.formState.errors.fullName ? (
              <p className="mt-1 text-xs text-rose-600">
                {editForm.formState.errors.fullName.message}
              </p>
            ) : null}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="edit-role">
              Role
            </label>
            <select id="edit-role" {...editForm.register('role')}>
              {roleOptions.map((option) => (
                <option
                  key={option}
                  value={option}
                  disabled={!manageableRoles.includes(option)}
                >
                  {option}
                </option>
              ))}
            </select>
            {editForm.formState.errors.role ? (
              <p className="mt-1 text-xs text-rose-600">
                {editForm.formState.errors.role.message}
              </p>
            ) : null}
          </div>

          <div>
            <label
              className="mb-1 block text-sm font-medium text-slate-700"
              htmlFor="edit-designation"
            >
              Designation
            </label>
            <input id="edit-designation" type="text" {...editForm.register('designation')} />
            {editForm.formState.errors.designation ? (
              <p className="mt-1 text-xs text-rose-600">
                {editForm.formState.errors.designation.message}
              </p>
            ) : null}
          </div>

          {editForm.formState.errors.root?.message ? (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {editForm.formState.errors.root.message}
            </p>
          ) : null}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => setEditingUser(null)}
              className="w-1/2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={editMutation.isPending}
              className="w-1/2 rounded-lg bg-teal-600 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {editMutation.isPending ? 'Saving...' : 'Update'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        title="Password Expired"
        isOpen={Boolean(expiredPasswordState)}
        onClose={() => setExpiredPasswordState(null)}
      >
        <div className="space-y-3 text-sm text-slate-700">
          <p>
            Password for <span className="font-semibold">{expiredPasswordState?.label}</span> has
            been reset.
          </p>
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900">
            Password has been reset to:{' '}
            <span className="font-semibold">{expiredPasswordState?.password}</span>
          </p>
          <p>User must change it on next login.</p>
          <button
            type="button"
            onClick={() => setExpiredPasswordState(null)}
            className="w-full rounded-lg bg-teal-600 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-700"
          >
            Close
          </button>
        </div>
      </Modal>

      <Modal
        title="Delete User"
        isOpen={Boolean(userPendingDelete)}
        onClose={closeDeleteModal}
        closable={!deleteMutation.isPending}
      >
        <div className="space-y-4 text-sm text-slate-700">
          <p>Are you sure you want to delete this user?</p>
          {userPendingDelete ? (
            <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
              <span className="block font-semibold text-slate-700">
                {getUserPrimaryLabel(userPendingDelete)}
              </span>
              <span>{userPendingDelete.email}</span>
              <span className="block">{userPendingDelete.id}</span>
            </p>
          ) : null}
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={closeDeleteModal}
              disabled={deleteMutation.isPending}
              className="w-1/2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-70"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDeleteUser}
              disabled={deleteMutation.isPending}
              className="w-1/2 rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </Modal>
    </section>
  );
};

export default UsersPage;

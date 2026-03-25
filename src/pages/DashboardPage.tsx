import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { useAuthStore } from '../auth/authStore';
import Table from '../components/Table';
import { getMyMonthlyAttendance } from '../services/attendanceService';
import { getDashboard } from '../services/dashboardService';
import { fixLeaveBalances, getLeaveBalance, getLeaveTypes } from '../services/leaveService';
import type { AttendanceReportSummary } from '../types';
import { formatDate, formatTime } from '../utils/date';
import { getErrorMessage } from '../utils/error';
import { buildLeaveBalanceDisplayItems } from '../utils/leaveBalance';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
}

interface AttendanceSummarySectionProps {
  title: string;
  summary?: AttendanceReportSummary;
  isLoading: boolean;
  emptyMessage: string;
}

const MetricCard = ({ title, value, subtitle }: MetricCardProps) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
    <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
    {subtitle ? <p className="mt-1 text-sm text-slate-500">{subtitle}</p> : null}
  </div>
);

const AttendanceSummarySection = ({
  title,
  summary,
  isLoading,
  emptyMessage,
}: AttendanceSummarySectionProps) => {
  const total =
    summary?.total ?? ((summary?.present ?? 0) + (summary?.halfDay ?? 0) + (summary?.absent ?? 0));

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
        <p className="mt-1 text-sm text-slate-600">
          Present, half day, and absent totals for the current month.
        </p>
      </div>

      {isLoading ? (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
          Loading attendance summary...
        </div>
      ) : (
        <>
          <div className="mt-4 grid gap-3 md:grid-cols-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                Present
              </p>
              <p className="mt-2 text-3xl font-bold text-emerald-900">
                {summary?.present ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                Half Day
              </p>
              <p className="mt-2 text-3xl font-bold text-amber-900">
                {summary?.halfDay ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-rose-700">
                Absent
              </p>
              <p className="mt-2 text-3xl font-bold text-rose-900">
                {summary?.absent ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">{total}</p>
            </div>
          </div>

          {total === 0 ? (
            <p className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
              {emptyMessage}
            </p>
          ) : null}
        </>
      )}
    </div>
  );
};

const DashboardPage = () => {
  const queryClient = useQueryClient();
  const role = useAuthStore((state) => state.role);

  const dashboardQuery = useQuery({
    queryKey: ['dashboard', role],
    queryFn: getDashboard,
    enabled: role === 'ADMIN' || role === 'HR' || role === 'EMPLOYEE',
  });

  const ownMonthlyQuery = useQuery({
    queryKey: ['attendance-me-monthly'],
    queryFn: getMyMonthlyAttendance,
    enabled: role === 'EMPLOYEE' || role === 'HR',
  });

  const leaveTypesQuery = useQuery({
    queryKey: ['dashboard', 'leave-types'],
    queryFn: getLeaveTypes,
    enabled: role === 'EMPLOYEE',
  });

  const leaveBalanceQuery = useQuery({
    queryKey: ['dashboard', 'leave-balance'],
    queryFn: getLeaveBalance,
    enabled: role === 'EMPLOYEE',
  });

  useEffect(() => {
    if (dashboardQuery.error) {
      toast.error(getErrorMessage(dashboardQuery.error));
    }
  }, [dashboardQuery.error]);

  useEffect(() => {
    if (ownMonthlyQuery.error) {
      toast.error(getErrorMessage(ownMonthlyQuery.error));
    }
  }, [ownMonthlyQuery.error]);

  useEffect(() => {
    if (leaveTypesQuery.error) {
      toast.error(getErrorMessage(leaveTypesQuery.error));
    }
  }, [leaveTypesQuery.error]);

  useEffect(() => {
    if (leaveBalanceQuery.error) {
      toast.error(getErrorMessage(leaveBalanceQuery.error));
    }
  }, [leaveBalanceQuery.error]);

  const fixLeaveBalancesMutation = useMutation({
    mutationFn: fixLeaveBalances,
    onSuccess: () => {
      toast.success('Leave balances updated successfully');
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['leave-balance'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'leave-balance'] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const dashboard = dashboardQuery.data;
  const employeeLeaveTypes = leaveTypesQuery.data ?? [];
  const employeeLeaveBalances = leaveBalanceQuery.data ?? [];
  const leaveBalanceDisplayItems = buildLeaveBalanceDisplayItems({
    leaveTypes: employeeLeaveTypes,
    balances: employeeLeaveBalances,
  });
  const hasPendingLeaveBalanceState =
    employeeLeaveTypes.length > 0 &&
    leaveBalanceDisplayItems.some((balance) => balance.state !== 'ready');
  const leaveSummary = leaveBalanceDisplayItems.reduce(
    (acc, balance) => {
      if (balance.state !== 'ready') {
        return acc;
      }

      acc.total += balance.total ?? 0;
      acc.used += balance.used ?? 0;
      acc.remaining += balance.remaining ?? 0;
      return acc;
    },
    { total: 0, used: 0, remaining: 0 },
  );

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Dashboard</h2>
        <p className="mt-1 text-sm text-slate-600">
          Real-time summary tailored to your role.
        </p>
      </div>

      {role === 'ADMIN' ? (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Leave Balance Maintenance</h3>
                <p className="mt-1 text-sm text-slate-600">
                  Trigger the backend fix for incorrect leave balances.
                </p>
              </div>

              <button
                type="button"
                onClick={() => fixLeaveBalancesMutation.mutate()}
                disabled={fixLeaveBalancesMutation.isPending}
                className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {fixLeaveBalancesMutation.isPending
                  ? 'Fixing Leave Balances...'
                  : 'Fix Leave Balances'}
              </button>
            </div>
          </div>

          {dashboardQuery.isLoading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 shadow-sm">
              Loading dashboard...
            </div>
          ) : null}

          {dashboard ? (
            <div className="grid gap-4 md:grid-cols-3">
              <MetricCard title="Total Employees" value={dashboard.totalEmployees ?? 0} />
              <MetricCard title="Today Attendance" value={dashboard.todayAttendanceCount ?? 0} />
              <MetricCard title="Pending Leaves" value={dashboard.pendingLeaves ?? 0} />
            </div>
          ) : null}
        </>
      ) : null}

      {role === 'HR' ? (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-1">
            <MetricCard
              title="Pending Approvals"
              value={dashboardQuery.isLoading ? '...' : dashboard?.pendingApprovals ?? 0}
              subtitle="Leave requests awaiting your review"
            />
          </div>

          <AttendanceSummarySection
            title="My Attendance (This Month)"
            summary={ownMonthlyQuery.data}
            isLoading={ownMonthlyQuery.isLoading}
            emptyMessage="No attendance data for this month."
          />
        </div>
      ) : null}

      {role === 'EMPLOYEE' ? (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <MetricCard
              title="Leave Total"
              value={
                dashboardQuery.isLoading || leaveTypesQuery.isLoading || leaveBalanceQuery.isLoading
                  ? '...'
                  : hasPendingLeaveBalanceState
                    ? '--'
                    : leaveSummary.total
              }
            />
            <MetricCard
              title="Leave Used"
              value={
                dashboardQuery.isLoading || leaveTypesQuery.isLoading || leaveBalanceQuery.isLoading
                  ? '...'
                  : hasPendingLeaveBalanceState
                    ? '--'
                    : leaveSummary.used
              }
            />
            <MetricCard
              title="Leave Remaining"
              value={
                dashboardQuery.isLoading || leaveTypesQuery.isLoading || leaveBalanceQuery.isLoading
                  ? '...'
                  : hasPendingLeaveBalanceState
                    ? '--'
                    : leaveSummary.remaining
              }
            />
          </div>

          {!leaveTypesQuery.isLoading && !leaveBalanceQuery.isLoading && hasPendingLeaveBalanceState ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
              Leave balance not initialized yet.
            </div>
          ) : null}

          {!leaveTypesQuery.isLoading &&
          !leaveBalanceQuery.isLoading &&
          leaveBalanceDisplayItems.length ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-900">Leave Balance by Type</h3>
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                {leaveBalanceDisplayItems.map((balance) => {
                  return (
                    <div
                      key={balance.key}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                    >
                      <p className="text-sm font-semibold text-slate-900">{balance.label}</p>
                      {balance.state === 'not_initialized' ? (
                        <p className="mt-2 text-xs font-medium text-amber-700">
                          Leave balance not initialized yet.
                        </p>
                      ) : (
                        <>
                          <p className="mt-2 text-xs text-slate-600">
                            Total: {balance.total ?? '--'}
                          </p>
                          <p className="text-xs text-slate-600">Used: {balance.used ?? '--'}</p>
                          <p className="text-xs font-semibold text-emerald-700">
                            Remaining: {balance.remaining ?? '--'}
                          </p>
                          {balance.exceedsPolicyLimit ? (
                            <p className="mt-2 text-xs font-medium text-rose-700">
                              Exceeds policy limit (LOP may apply)
                            </p>
                          ) : null}
                          {balance.state === 'partial' ? (
                            <p className="mt-2 text-xs font-medium text-amber-700">
                              Leave balance details are still loading.
                            </p>
                          ) : null}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          <AttendanceSummarySection
            title="My Attendance (This Month)"
            summary={ownMonthlyQuery.data}
            isLoading={ownMonthlyQuery.isLoading}
            emptyMessage="No attendance data for this month."
          />

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900">Recent Attendance</h3>
            {dashboardQuery.isLoading ? (
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                Loading recent attendance...
              </div>
            ) : (
              <div className="mt-4">
                <Table
                  data={dashboard?.recentAttendance ?? []}
                  rowKey={(record) => record.id || `${record.userId}-${record.date}`}
                  emptyMessage="No recent attendance records."
                  columns={[
                    {
                      key: 'date',
                      header: 'Date',
                      render: (record) => formatDate(record.date),
                    },
                    {
                      key: 'clockIn',
                      header: 'Clock In',
                      render: (record) => formatTime(record.clockIn),
                    },
                    {
                      key: 'clockOut',
                      header: 'Clock Out',
                      render: (record) => formatTime(record.clockOut),
                    },
                    {
                      key: 'status',
                      header: 'Status',
                      render: (record) => record.status,
                    },
                  ]}
                />
              </div>
            )}
          </div>
        </div>
      ) : null}

      {role && !dashboardQuery.isLoading && !dashboard && role === 'ADMIN' ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 shadow-sm">
          Dashboard data is not available right now.
        </div>
      ) : null}
    </section>
  );
};

export default DashboardPage;

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import FilterBar from './FilterBar';
import { getAttendanceReport } from '../services/attendanceService';
import type { Role, UserSearchResult } from '../types';
import { getMonthInputValue } from '../utils/date';
import { getErrorMessage } from '../utils/error';
import { getUserPrimaryLabel } from '../utils/user';

interface AttendanceAnalyticsProps {
  role: Role | null;
  title?: string;
  emptyMessage?: string;
  teamDescription?: string;
  ownDescription?: string;
}

const AttendanceAnalytics = ({
  role,
  title = 'Attendance Analytics',
  emptyMessage = 'No attendance data for the selected month.',
  teamDescription = 'Review the monthly team summary, or search for an employee to switch to an individual view.',
  ownDescription = 'Review your attendance summary for the selected month.',
}: AttendanceAnalyticsProps) => {
  const [month, setMonth] = useState(getMonthInputValue());
  const [selectedUser, setSelectedUser] = useState<UserSearchResult | null>(null);
  const [searchValue, setSearchValue] = useState('');

  const canSearchUsers = role === 'HR' || role === 'ADMIN';
  const selectedUserId = canSearchUsers
    ? selectedUser?.userId ?? selectedUser?.id
    : undefined;
  const selectedUserLabel = selectedUser ? getUserPrimaryLabel(selectedUser) : null;

  const reportQuery = useQuery({
    queryKey: ['attendance-report', role ?? 'unknown', month, selectedUserId ?? 'all'],
    queryFn: () =>
      getAttendanceReport({
        month,
        ...(selectedUserId ? { userId: selectedUserId } : {}),
      }),
    enabled: Boolean(month),
  });

  useEffect(() => {
    if (reportQuery.error) {
      toast.error(getErrorMessage(reportQuery.error));
    }
  }, [reportQuery.error]);

  const totalDays = reportQuery.data?.total ?? 0;
  const hasNoAttendanceData = Boolean(reportQuery.data && totalDays === 0);
  const reportUserLabel = reportQuery.data?.userFullName?.trim() || selectedUserLabel;
  const activeDescription = canSearchUsers
    ? reportUserLabel
      ? `Showing monthly attendance for ${reportUserLabel}.`
      : teamDescription
    : ownDescription;

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div>
        <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
        <p className="mt-1 text-sm text-slate-600">{activeDescription}</p>
      </div>

      <FilterBar
        pageName="Attendance"
        role={role}
        month={month}
        onMonthChange={setMonth}
        selectedUser={selectedUser}
        searchValue={searchValue}
        onSearchValueChange={setSearchValue}
        onUserChange={setSelectedUser}
      />

      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
        {reportUserLabel
          ? `Viewing individual attendance for ${reportUserLabel} in ${month}.`
          : `Viewing ${canSearchUsers ? 'team' : 'your'} attendance summary for ${month}.`}
        <span className="ml-2 font-medium text-slate-800">
          Effective present: {reportQuery.data?.effectivePresent ?? 0}
        </span>
      </div>

      {reportQuery.isLoading || reportQuery.isFetching ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
          Loading analytics...
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
              Present
            </p>
            <p className="mt-2 text-3xl font-bold text-emerald-900">
              {reportQuery.data?.present ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-rose-700">
              Absent
            </p>
            <p className="mt-2 text-3xl font-bold text-rose-900">
              {reportQuery.data?.absent ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
              Half Day
            </p>
            <p className="mt-2 text-3xl font-bold text-amber-900">
              {reportQuery.data?.halfDay ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Total
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {totalDays}
            </p>
          </div>
        </div>
      )}

      {hasNoAttendanceData ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
          {emptyMessage}
        </div>
      ) : null}
    </div>
  );
};

export default AttendanceAnalytics;

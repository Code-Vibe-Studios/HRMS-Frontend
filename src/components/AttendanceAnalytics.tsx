import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import FilterBar from './FilterBar';
import {
  exportAttendanceReport,
  getAttendanceReport,
} from '../services/attendanceService';
import type { DownloadableFile, Role, UserSearchResult } from '../types';
import {
  addYearsToDateInputValue,
  formatDate,
  getLocalDateInputValue,
  getMonthDateRange,
  getStartOfMonthInputValue,
} from '../utils/date';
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
  emptyMessage = 'No attendance data for the selected period.',
  teamDescription = 'Review the selected period attendance summary, or search for an employee to switch to an individual view.',
  ownDescription = 'Review your attendance summary for the selected period.',
}: AttendanceAnalyticsProps) => {
  const [fromDate, setFromDate] = useState(() => getStartOfMonthInputValue());
  const [toDate, setToDate] = useState(() => getLocalDateInputValue());
  const [selectedUser, setSelectedUser] = useState<UserSearchResult | null>(null);
  const [searchValue, setSearchValue] = useState('');

  const canSearchUsers = role === 'HR' || role === 'ADMIN';
  const selectedUserId = canSearchUsers
    ? selectedUser?.userId ?? selectedUser?.id
    : undefined;
  const selectedUserLabel = selectedUser ? getUserPrimaryLabel(selectedUser) : null;
  const hasPartialDateRange = Boolean(
    (fromDate && !toDate) || (!fromDate && toDate),
  );
  const maxAllowedToDate = fromDate ? addYearsToDateInputValue(fromDate, 1) : null;
  const dateRangeError =
    hasPartialDateRange
      ? 'From Date and To Date are both required.'
      : fromDate && toDate && fromDate > toDate
      ? 'From Date cannot be after To Date.'
      : maxAllowedToDate && toDate && toDate > maxAllowedToDate
      ? 'Date range cannot exceed 1 year.'
      : null;
  const canFetchReport = Boolean(fromDate && toDate && !dateRangeError);
  const effectiveQueryKey = [
    'attendance-report',
    role ?? 'unknown',
    fromDate,
    toDate,
    selectedUserId ?? 'all',
  ];

  const reportQuery = useQuery({
    queryKey: effectiveQueryKey,
    queryFn: () =>
      getAttendanceReport({
        fromDate,
        toDate,
        ...(selectedUserId ? { userId: selectedUserId } : {}),
      }),
    enabled: canFetchReport,
  });

  useEffect(() => {
    if (reportQuery.error) {
      toast.error(getErrorMessage(reportQuery.error));
    }
  }, [reportQuery.error]);

  const exportMutation = useMutation({
    mutationFn: exportAttendanceReport,
    onSuccess: (file) => {
      saveDownloadedFile(file);
      toast.success('Attendance export download started.');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const totalDays = reportQuery.data?.total ?? 0;
  const hasAttendanceData = totalDays > 0;
  const hasNoAttendanceData = Boolean(reportQuery.data && totalDays === 0);
  const reportUserLabel = reportQuery.data?.userFullName?.trim() || selectedUserLabel;
  const activePeriodLabel = `${formatDate(fromDate)} to ${formatDate(toDate)}`;
  const activeDescription = canSearchUsers
    ? reportUserLabel
      ? `Showing attendance for ${reportUserLabel} for the selected period.`
      : teamDescription
    : ownDescription;
  const selectedMonthKey =
    fromDate && toDate && fromDate.slice(0, 7) === toDate.slice(0, 7)
      ? fromDate.slice(0, 7)
      : null;
  const fullMonthRange = selectedMonthKey ? getMonthDateRange(selectedMonthKey) : null;
  const isPartialSingleMonthRange = Boolean(
    fullMonthRange &&
      (fromDate !== fullMonthRange.fromDate || toDate !== fullMonthRange.toDate),
  );

  const fullMonthAvailabilityQuery = useQuery({
    queryKey: [
      'attendance-report',
      'full-month-hint',
      role ?? 'unknown',
      fullMonthRange?.fromDate ?? 'none',
      fullMonthRange?.toDate ?? 'none',
      selectedUserId ?? 'all',
    ],
    queryFn: () =>
      getAttendanceReport({
        fromDate: fullMonthRange!.fromDate,
        toDate: fullMonthRange!.toDate,
        ...(selectedUserId ? { userId: selectedUserId } : {}),
      }),
    enabled:
      canFetchReport &&
      hasNoAttendanceData &&
      isPartialSingleMonthRange &&
      Boolean(fullMonthRange),
  });

  const shouldShowFullMonthWarning = Boolean(
    fullMonthAvailabilityQuery.data && fullMonthAvailabilityQuery.data.total > 0,
  );
  const isExportDisabled =
    reportQuery.isLoading ||
    reportQuery.isFetching ||
    exportMutation.isPending ||
    Boolean(dateRangeError) ||
    !fromDate ||
    !toDate ||
    !hasAttendanceData;

  const handleExport = async () => {
    if (dateRangeError) {
      toast.error(dateRangeError);
      return;
    }

    if (!fromDate || !toDate) {
      toast.error('From Date and To Date are required.');
      return;
    }

    try {
      await exportMutation.mutateAsync({
        fromDate,
        toDate,
        ...(selectedUserId ? { userId: selectedUserId } : {}),
      });
    } catch {
      return;
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div>
        <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
        <p className="mt-1 text-sm text-slate-600">{activeDescription}</p>
      </div>

      <FilterBar
        pageName="Attendance"
        role={role}
        fromDate={fromDate}
        toDate={toDate}
        onFromDateChange={setFromDate}
        onToDateChange={setToDate}
        dateRangeError={dateRangeError}
        dateRangeHelperText="Filters update automatically when the date range or employee changes."
        showMonthFilter={false}
        selectedUser={selectedUser}
        searchValue={searchValue}
        onSearchValueChange={setSearchValue}
        onUserChange={setSelectedUser}
        actions={
          <button
            type="button"
            onClick={handleExport}
            disabled={isExportDisabled}
            className="w-full rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
          >
            {exportMutation.isPending ? 'Exporting...' : 'Export'}
          </button>
        }
      />

      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
        {reportUserLabel
          ? `Viewing attendance for ${reportUserLabel} for ${activePeriodLabel}.`
          : `Viewing ${canSearchUsers ? 'team' : 'your'} attendance summary for ${activePeriodLabel}.`}
        <span className="ml-2 font-medium text-slate-800">
          Effective present: {reportQuery.data?.effectivePresent ?? 0}
        </span>
      </div>

      {dateRangeError ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {dateRangeError}
        </div>
      ) : reportQuery.isLoading || reportQuery.isFetching ? (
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

      {shouldShowFullMonthWarning && fullMonthRange ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          This partial range has no results, but the full month contains attendance data.
          Bulk-uploaded monthly attendance is only available when you select the full month.
          Try {formatDate(fullMonthRange.fromDate)} to {formatDate(fullMonthRange.toDate)}.
        </div>
      ) : null}
    </div>
  );
};

const saveDownloadedFile = ({ blob, fileName }: DownloadableFile) => {
  const objectUrl = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');

  anchor.href = objectUrl;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(() => {
    window.URL.revokeObjectURL(objectUrl);
  }, 0);
};

export default AttendanceAnalytics;

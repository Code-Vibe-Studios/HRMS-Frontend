import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { getAttendanceReport } from '../services/attendanceService';
import { formatDate, getLocalDateInputValue } from '../utils/date';
import { getErrorMessage } from '../utils/error';

interface AttendanceAnalyticsProps {
  title?: string;
  defaultDescription?: string;
  rangeDescription?: string;
  emptyMessage?: string;
}

const AttendanceAnalytics = ({
  title = 'Attendance Analytics',
  defaultDescription = "Today's attendance summary is shown by default. Add a range to review history.",
  rangeDescription = 'Review attendance trends for the selected date range.',
  emptyMessage = 'No attendance data for selected date.',
}: AttendanceAnalyticsProps) => {
  const today = getLocalDateInputValue();
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [appliedFilters, setAppliedFilters] = useState<{
    from?: string;
    to?: string;
  }>({
    from: today,
    to: today,
  });

  const reportQuery = useQuery({
    queryKey: ['attendance-report', appliedFilters.from, appliedFilters.to],
    queryFn: () =>
      getAttendanceReport({
        from: appliedFilters.from,
        to: appliedFilters.to,
      }),
  });

  useEffect(() => {
    if (reportQuery.error) {
      toast.error(getErrorMessage(reportQuery.error));
    }
  }, [reportQuery.error]);

  const totalDays = useMemo(() => {
    const report = reportQuery.data;
    if (!report) {
      return 0;
    }

    return report.total;
  }, [reportQuery.data]);
  const hasInvalidRange = Boolean(fromDate && toDate && fromDate > toDate);
  const hasNoAttendanceData = Boolean(reportQuery.data && totalDays === 0);
  const isDefaultTodayView = appliedFilters.from === today && appliedFilters.to === today;

  const onApplyFilters = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (hasInvalidRange) {
      return;
    }

    setAppliedFilters({
      from: fromDate || undefined,
      to: toDate || undefined,
    });
  };

  const resetFilters = () => {
    setFromDate(today);
    setToDate(today);
    setAppliedFilters({
      from: today,
      to: today,
    });
  };

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div>
        <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
        <p className="mt-1 text-sm text-slate-600">
          {isDefaultTodayView
            ? defaultDescription
            : rangeDescription}
        </p>
      </div>

      <form className="grid gap-3 md:grid-cols-3" onSubmit={onApplyFilters}>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="analytics-fromDate">
            From Date
          </label>
          <input
            id="analytics-fromDate"
            type="date"
            value={fromDate}
            max={toDate || undefined}
            onChange={(event) => setFromDate(event.target.value)}
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="analytics-toDate">
            To Date
          </label>
          <input
            id="analytics-toDate"
            type="date"
            value={toDate}
            min={fromDate || undefined}
            onChange={(event) => setToDate(event.target.value)}
          />
        </div>

        <div className="flex items-end gap-2">
          <button
            type="submit"
            disabled={reportQuery.isFetching || hasInvalidRange}
            className="w-full rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {reportQuery.isFetching ? 'Loading...' : 'Apply'}
          </button>
          <button
            type="button"
            onClick={resetFilters}
            className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Reset
          </button>
        </div>
      </form>

      {hasInvalidRange ? (
        <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          To Date must be on or after From Date.
        </p>
      ) : null}

      {!isDefaultTodayView ? (
        <p className="text-sm text-slate-500">
          Showing range:{' '}
          {appliedFilters.from ? formatDate(appliedFilters.from) : 'Today'} to{' '}
          {appliedFilters.to ? formatDate(appliedFilters.to) : 'Today'}
        </p>
      ) : null}

      {reportQuery.isLoading ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
          Loading analytics...
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Present</p>
            <p className="mt-2 text-3xl font-bold text-emerald-900">
              {reportQuery.data?.present ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">Half Day</p>
            <p className="mt-2 text-3xl font-bold text-amber-900">
              {reportQuery.data?.halfDay ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-rose-700">Absent</p>
            <p className="mt-2 text-3xl font-bold text-rose-900">
              {reportQuery.data?.absent ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{totalDays}</p>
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

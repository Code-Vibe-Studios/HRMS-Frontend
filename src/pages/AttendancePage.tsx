import { useEffect, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { useAuthStore } from '../auth/authStore';
import AttendanceAnalytics from '../components/AttendanceAnalytics';
import {
  clockIn,
  clockOut,
  getTodayAttendance,
} from '../services/attendanceService';
import {
  formatTime,
  getWorkedHours,
} from '../utils/date';
import { getErrorMessage } from '../utils/error';

const todayStatusLabel: Record<string, string> = {
  NOT_CLOCKED_IN: 'Not clocked in',
  CLOCKED_IN: 'Clocked in',
  COMPLETED: 'Completed',
};

const statusBadgeClass: Record<string, string> = {
  NOT_CLOCKED_IN: 'bg-slate-100 text-slate-700',
  CLOCKED_IN: 'bg-amber-100 text-amber-800',
  COMPLETED: 'bg-emerald-100 text-emerald-800',
  HALF_DAY: 'bg-orange-100 text-orange-800',
  ABSENT: 'bg-rose-100 text-rose-800',
  PRESENT: 'bg-emerald-100 text-emerald-800',
};

const AttendancePage = () => {
  const queryClient = useQueryClient();
  const role = useAuthStore((state) => state.role);
  const todayAttendanceQueryKey = ['todayAttendance'] as const;

  const canSelfTrack = role === 'EMPLOYEE' || role === 'HR';
  const canViewTeam = role === 'HR' || role === 'ADMIN';
  const canViewOwnAnalytics = role === 'EMPLOYEE';

  const todayAttendanceQuery = useQuery({
    queryKey: todayAttendanceQueryKey,
    queryFn: getTodayAttendance,
    enabled: canSelfTrack,
  });

  useEffect(() => {
    if (todayAttendanceQuery.error) {
      toast.error(getErrorMessage(todayAttendanceQuery.error));
    }
  }, [todayAttendanceQuery.error]);

  const clockInMutation = useMutation({
    mutationFn: clockIn,
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const clockOutMutation = useMutation({
    mutationFn: clockOut,
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const today = todayAttendanceQuery.data ?? null;

  const clockInTime = today?.clockIn ?? null;
  const clockOutTime = today?.clockOut ?? null;

  const derivedTodayStatus = useMemo(() => {
    if (clockOutTime) {
      return 'COMPLETED';
    }

    if (clockInTime) {
      return 'CLOCKED_IN';
    }

    if (today?.status === 'COMPLETED' || today?.status === 'CLOCKED_IN') {
      return today.status;
    }

    return 'NOT_CLOCKED_IN';
  }, [clockInTime, clockOutTime, today?.status]);

  const workedHours = useMemo(() => {
    if (!today) {
      return null;
    }

    if (typeof today.workedHours === 'number') {
      return today.workedHours;
    }

    return getWorkedHours(clockInTime, clockOutTime);
  }, [clockInTime, clockOutTime, today]);

  const isClockInDisabled =
    !canSelfTrack ||
    clockInMutation.isPending ||
    Boolean(clockInTime);

  const isClockOutDisabled =
    !canSelfTrack ||
    clockOutMutation.isPending ||
    !clockInTime ||
    Boolean(clockOutTime);

  const handleClockIn = async () => {
    try {
      const attendance = await clockInMutation.mutateAsync();
      queryClient.setQueryData(todayAttendanceQueryKey, attendance);
      await todayAttendanceQuery.refetch();
      await queryClient.invalidateQueries({ queryKey: ['attendance-report'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Clock in successful.');
    } catch {
      return;
    }
  };

  const handleClockOut = async () => {
    try {
      const attendance = await clockOutMutation.mutateAsync();
      queryClient.setQueryData(todayAttendanceQueryKey, attendance);
      await todayAttendanceQuery.refetch();
      await queryClient.invalidateQueries({ queryKey: ['attendance-report'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Clock out successful.');
    } catch {
      return;
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Attendance</h2>
        <p className="mt-1 text-sm text-slate-600">
          Track daily attendance and review team records based on role access.
        </p>
      </div>

      {canViewOwnAnalytics ? (
        <AttendanceAnalytics
          role={role}
          ownDescription="Review your attendance summary for the selected period."
          emptyMessage="No attendance data for the selected period."
        />
      ) : null}

      {canSelfTrack ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900">Today Status</h3>

          {todayAttendanceQuery.isLoading ? (
            <p className="mt-3 text-sm text-slate-600">Loading today attendance...</p>
          ) : (
            <>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${statusBadgeClass[derivedTodayStatus] || 'bg-slate-100 text-slate-700'}`}
                >
                  {todayStatusLabel[derivedTodayStatus] || derivedTodayStatus}
                </span>
                <span className="text-sm text-slate-600">
                  Clock-in: {formatTime(clockInTime)}
                </span>
                <span className="text-sm text-slate-600">
                  Clock-out: {formatTime(clockOutTime)}
                </span>
                {derivedTodayStatus === 'COMPLETED' && workedHours !== null ? (
                  <span className="text-sm font-medium text-emerald-700">
                    Worked: {workedHours.toFixed(2)} hrs
                  </span>
                ) : null}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {!clockInTime ? (
                  <button
                    type="button"
                    onClick={handleClockIn}
                    disabled={isClockInDisabled}
                    className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {clockInMutation.isPending ? 'Clocking In...' : 'Clock In'}
                  </button>
                ) : null}

                {clockInTime && !clockOutTime ? (
                  <button
                    type="button"
                    onClick={handleClockOut}
                    disabled={isClockOutDisabled}
                    className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {clockOutMutation.isPending ? 'Clocking Out...' : 'Clock Out'}
                  </button>
                ) : null}

                {clockOutTime ? (
                  <span className="inline-flex items-center rounded-lg bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">
                    Attendance completed
                  </span>
                ) : null}
              </div>
            </>
          )}
        </div>
      ) : null}

      {canViewTeam ? (
        <AttendanceAnalytics
          role={role}
          title="Team Attendance Analytics"
          emptyMessage="No attendance data for the selected period."
          teamDescription="Review the tenant-wide attendance summary for the selected period, or search for an employee to view individual attendance."
        />
      ) : null}
    </section>
  );
};

export default AttendancePage;

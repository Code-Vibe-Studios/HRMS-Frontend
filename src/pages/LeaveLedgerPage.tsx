import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import { useAuthStore } from '../auth/authStore';
import AsyncUserSearchDropdown from '../components/AsyncUserSearchDropdown';
import Table from '../components/Table';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useLeaveLedger } from '../hooks/useLeaveLedger';
import type { LeaveLedgerEntry, UserSearchResult } from '../types';
import { formatUtcDate, getMonthInputValue } from '../utils/date';
import { getErrorMessage } from '../utils/error';
import { getUserPrimaryLabel, getUserSecondaryLabel } from '../utils/user';

const formatLedgerChange = (value: number) => {
  if (Number.isInteger(value)) {
    return value > 0 ? `+${value}` : String(value);
  }

  const formatted = value.toFixed(2);
  return value > 0 ? `+${formatted}` : formatted;
};

const LeaveLedgerPage = () => {
  const role = useAuthStore((state) => state.role);

  const [month, setMonth] = useState(() => getMonthInputValue());
  const [searchValue, setSearchValue] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserSearchResult | null>(null);
  const [page, setPage] = useState(0);
  const pageSize = 20;

  const canSearchEmployees = role === 'HR' || role === 'ADMIN';
  const debouncedSearch = useDebouncedValue(searchValue.trim(), 300);
  const appliedSearch =
    canSearchEmployees && !selectedUser ? debouncedSearch || undefined : undefined;

  const ledgerQuery = useLeaveLedger({
    role,
    month,
    userId: canSearchEmployees ? selectedUser?.id : undefined,
    search: appliedSearch,
    page,
    size: pageSize,
  });

  useEffect(() => {
    if (ledgerQuery.error) {
      toast.error(getErrorMessage(ledgerQuery.error));
    }
  }, [ledgerQuery.error]);

  const ledgerResult = ledgerQuery.data;
  const ledgerEntries = ledgerResult?.content ?? [];
  const currentPage = ledgerResult?.page ?? page;
  const totalPages = Math.max(ledgerResult?.totalPages ?? 0, 1);
  const totalElements = ledgerResult?.totalElements ?? 0;
  const canPrev = currentPage > 0;
  const canNext = currentPage + 1 < totalPages;
  const title = role === 'EMPLOYEE' ? 'My Leave History' : 'Leave Ledger';
  const subtitle =
    role === 'EMPLOYEE'
      ? 'Review your leave balance changes month by month.'
      : 'Review leave balance changes for yourself and employees in your scope.';

  const getEmployeeDetails = (entry: LeaveLedgerEntry) => {
    const employee = {
      id: entry.userId,
      email: entry.email,
      userFullName: entry.userFullName,
      fullName: entry.fullName,
      employeeName: entry.employeeName,
      name: entry.name,
    };

    return {
      primary: getUserPrimaryLabel(employee, '--'),
      secondary: getUserSecondaryLabel(employee),
    };
  };

  const columns = [
    {
      key: 'date',
      header: 'Date',
      render: (entry: LeaveLedgerEntry) => formatUtcDate(entry.date),
    },
    ...(canSearchEmployees
      ? [
          {
            key: 'employeeName',
            header: 'Employee Name',
            render: (entry: LeaveLedgerEntry) => {
              const employee = getEmployeeDetails(entry);

              return (
                <div>
                  <p className="font-medium text-slate-900">{employee.primary}</p>
                  {employee.secondary ? (
                    <p className="text-xs text-slate-500">{employee.secondary}</p>
                  ) : null}
                </div>
              );
            },
          },
        ]
      : []),
    {
      key: 'leaveType',
      header: 'Leave Type',
      render: (entry: LeaveLedgerEntry) =>
        entry.leaveTypeName || entry.leaveType || 'N/A',
    },
    {
      key: 'change',
      header: 'Change (+/-)',
      render: (entry: LeaveLedgerEntry) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
            entry.change > 0
              ? 'bg-emerald-100 text-emerald-800'
              : entry.change < 0
                ? 'bg-rose-100 text-rose-800'
                : 'bg-slate-100 text-slate-700'
          }`}
        >
          {formatLedgerChange(entry.change)}
        </span>
      ),
    },
    {
      key: 'reason',
      header: 'Reason',
      render: (entry: LeaveLedgerEntry) => entry.reason || '--',
    },
    {
      key: 'description',
      header: 'Description',
      render: (entry: LeaveLedgerEntry) => entry.description || '--',
    },
  ];

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
          <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
        </div>

        {ledgerQuery.isFetching && !ledgerQuery.isLoading ? (
          <p className="text-sm font-medium text-teal-700">Refreshing records...</p>
        ) : null}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className={`grid gap-4 ${canSearchEmployees ? 'md:grid-cols-[200px_minmax(0,1fr)]' : 'md:grid-cols-[200px]'}`}>
          <div className="space-y-1">
            <label className="block text-sm font-medium text-slate-700" htmlFor="ledger-month">
              Month
            </label>
            <input
              id="ledger-month"
              type="month"
              value={month}
              onChange={(event) => {
                setMonth(event.target.value);
                setPage(0);
              }}
            />
          </div>

          {canSearchEmployees ? (
            <AsyncUserSearchDropdown
              value={selectedUser}
              searchValue={searchValue}
              onSearchValueChange={(value) => {
                setSearchValue(value);
                setPage(0);
              }}
              onChange={(value) => {
                setSelectedUser(value);
                setPage(0);
              }}
            />
          ) : null}
        </div>
      </div>

      {ledgerQuery.isLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600 shadow-sm">
          Loading leave ledger...
        </div>
      ) : (
        <div className="space-y-3">
          <Table
            data={ledgerEntries}
            rowKey={(entry) =>
              entry.id ||
              `${entry.date}-${entry.userId || entry.userFullName || entry.leaveTypeName || entry.change}`
            }
            emptyMessage="No records found"
            columns={columns}
          />

          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <p className="text-slate-600">
              Showing {ledgerEntries.length} record(s) on page {currentPage + 1} of {totalPages}
              {totalElements ? ` • ${totalElements} total` : ''}
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage((previousPage) => Math.max(0, previousPage - 1))}
                disabled={!canPrev || ledgerQuery.isFetching}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setPage((previousPage) => previousPage + 1)}
                disabled={!canNext || ledgerQuery.isFetching}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default LeaveLedgerPage;

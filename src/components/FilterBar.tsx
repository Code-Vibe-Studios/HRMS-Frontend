import { useId, type ReactNode } from 'react';

import AsyncUserSearchDropdown from './AsyncUserSearchDropdown';
import DateRangePicker from './DateRangePicker';
import type { Role, UserSearchResult } from '../types';

interface FilterBarProps {
  pageName: string;
  role: Role | null;
  month?: string;
  onMonthChange?: (value: string) => void;
  selectedUser: UserSearchResult | null;
  searchValue: string;
  onSearchValueChange: (value: string) => void;
  onUserChange: (value: UserSearchResult | null) => void;
  fromDate?: string;
  toDate?: string;
  onFromDateChange?: (value: string) => void;
  onToDateChange?: (value: string) => void;
  dateRangeError?: string | null;
  dateRangeHelperText?: string;
  showMonthFilter?: boolean;
  actions?: ReactNode;
  disabled?: boolean;
}

const FilterBar = ({
  pageName,
  role,
  month,
  onMonthChange,
  selectedUser,
  searchValue,
  onSearchValueChange,
  onUserChange,
  fromDate,
  toDate,
  onFromDateChange,
  onToDateChange,
  dateRangeError,
  dateRangeHelperText,
  showMonthFilter = true,
  actions,
  disabled = false,
}: FilterBarProps) => {
  const canSearchUsers = role === 'HR' || role === 'ADMIN';
  const fieldIdPrefix = useId().replace(/:/g, '');
  const shouldShowMonthFilter =
    showMonthFilter && typeof month === 'string' && Boolean(onMonthChange);
  const canUseDateRange =
    typeof fromDate === 'string' &&
    typeof toDate === 'string' &&
    Boolean(onFromDateChange) &&
    Boolean(onToDateChange);
  const monthInputId = `${pageName.toLowerCase().replace(/\s+/g, '-')}-${fieldIdPrefix}-month`;

  const gridClassName = shouldShowMonthFilter && canUseDateRange
    ? canSearchUsers
      ? actions
        ? 'md:grid-cols-2 xl:grid-cols-[180px_minmax(320px,1.4fr)_minmax(0,1fr)_auto]'
        : 'md:grid-cols-2 xl:grid-cols-[180px_minmax(320px,1.4fr)_minmax(0,1fr)]'
      : actions
        ? 'md:grid-cols-2 xl:grid-cols-[180px_minmax(320px,1fr)_auto]'
        : 'md:grid-cols-2 xl:grid-cols-[180px_minmax(320px,1fr)]'
    : canUseDateRange
      ? canSearchUsers
        ? actions
          ? 'md:grid-cols-2 xl:grid-cols-[minmax(320px,1.4fr)_minmax(0,1fr)_auto]'
          : 'md:grid-cols-2 xl:grid-cols-[minmax(320px,1.4fr)_minmax(0,1fr)]'
        : actions
          ? 'md:grid-cols-2 xl:grid-cols-[minmax(320px,1fr)_auto]'
          : 'md:grid-cols-[minmax(320px,1fr)]'
      : canSearchUsers
      ? 'xl:grid-cols-[220px_minmax(0,1fr)]'
      : 'md:grid-cols-[220px]';

  return (
    <div className={`grid gap-4 ${gridClassName}`}>
      {shouldShowMonthFilter ? (
        <div className="space-y-1">
          <label className="block text-sm font-medium text-slate-700" htmlFor={monthInputId}>
            Month
          </label>
          <input
            id={monthInputId}
            type="month"
            value={month}
            disabled={disabled}
            onChange={(event) => onMonthChange?.(event.target.value)}
          />
          <p className="text-xs text-slate-500">
            Filters update automatically when month or employee changes.
          </p>
        </div>
      ) : null}

      {canUseDateRange && onFromDateChange && onToDateChange ? (
        <DateRangePicker
          idPrefix={`${pageName.toLowerCase().replace(/\s+/g, '-')}-${fieldIdPrefix}`}
          fromDate={fromDate}
          toDate={toDate}
          onFromDateChange={onFromDateChange}
          onToDateChange={onToDateChange}
          disabled={disabled}
          error={dateRangeError}
          helperText={dateRangeHelperText}
        />
      ) : null}

      {canSearchUsers ? (
        <AsyncUserSearchDropdown
          value={selectedUser}
          searchValue={searchValue}
          onSearchValueChange={onSearchValueChange}
          onChange={onUserChange}
          disabled={disabled}
          label="Employee"
          placeholder="Search employee name or email"
        />
      ) : null}

      {actions ? <div className="flex items-end">{actions}</div> : null}
    </div>
  );
};

export default FilterBar;

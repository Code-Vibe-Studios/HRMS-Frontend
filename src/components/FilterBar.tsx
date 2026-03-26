import { useEffect } from 'react';

import AsyncUserSearchDropdown from './AsyncUserSearchDropdown';
import type { Role, UserSearchResult } from '../types';

interface FilterBarProps {
  pageName: string;
  role: Role | null;
  month: string;
  onMonthChange: (value: string) => void;
  selectedUser: UserSearchResult | null;
  searchValue: string;
  onSearchValueChange: (value: string) => void;
  onUserChange: (value: UserSearchResult | null) => void;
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
  disabled = false,
}: FilterBarProps) => {
  const canSearchUsers = role === 'HR' || role === 'ADMIN';
  const selectedUserId = selectedUser?.userId ?? selectedUser?.id ?? null;
  const monthInputId = `${pageName.toLowerCase().replace(/\s+/g, '-')}-month`;

  useEffect(() => {
    console.log('page', pageName, 'role', role, 'userId', selectedUserId);
  }, [pageName, role, selectedUserId]);

  return (
    <div
      className={`grid gap-4 ${
        canSearchUsers ? 'xl:grid-cols-[220px_minmax(0,1fr)]' : 'md:grid-cols-[220px]'
      }`}
    >
      <div className="space-y-1">
        <label className="block text-sm font-medium text-slate-700" htmlFor={monthInputId}>
          Month
        </label>
        <input
          id={monthInputId}
          type="month"
          value={month}
          disabled={disabled}
          onChange={(event) => onMonthChange(event.target.value)}
        />
        <p className="text-xs text-slate-500">
          Filters update automatically when month or employee changes.
        </p>
      </div>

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
    </div>
  );
};

export default FilterBar;

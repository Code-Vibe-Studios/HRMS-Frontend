import { useEffect, useRef, useState } from 'react';

import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useUserSearch } from '../hooks/useLeaveLedger';
import type { UserSearchResult } from '../types';
import { getUserPrimaryLabel } from '../utils/user';

interface AsyncUserSearchDropdownProps {
  value: UserSearchResult | null;
  searchValue: string;
  onSearchValueChange: (value: string) => void;
  onChange: (value: UserSearchResult | null) => void;
  disabled?: boolean;
  label?: string;
  placeholder?: string;
}

const AsyncUserSearchDropdown = ({
  value,
  searchValue,
  onSearchValueChange,
  onChange,
  disabled = false,
  label = 'Employee',
  placeholder = 'Search by full name or email',
}: AsyncUserSearchDropdownProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const selectedLabel = value ? getUserPrimaryLabel(value, '') : '';
  const debouncedSearch = useDebouncedValue(searchValue.trim(), 300);
  const isSearchActive =
    debouncedSearch.length > 0 && (!value || debouncedSearch !== selectedLabel);

  const searchQuery = useUserSearch({
    query: debouncedSearch,
    enabled: !disabled && isSearchActive,
  });

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, []);

  const handleInputChange = (nextValue: string) => {
    if (value) {
      onChange(null);
    }

    onSearchValueChange(nextValue);
    setIsOpen(true);
  };

  const handleSelect = (user: UserSearchResult) => {
    onChange(user);
    onSearchValueChange(getUserPrimaryLabel(user));
    setIsOpen(false);
  };

  const handleClear = () => {
    onChange(null);
    onSearchValueChange('');
    setIsOpen(false);
  };

  const shouldShowResults = isOpen && !disabled && isSearchActive;
  const results = searchQuery.data ?? [];

  return (
    <div className="space-y-1" ref={containerRef}>
      <label className="block text-sm font-medium text-slate-700" htmlFor="employee-search">
        {label}
      </label>

      <div className="relative">
        <input
          id="employee-search"
          type="text"
          value={searchValue}
          placeholder={placeholder}
          autoComplete="off"
          disabled={disabled}
          onFocus={() => {
            if (!disabled && searchValue.trim()) {
              setIsOpen(true);
            }
          }}
          onChange={(event) => {
            handleInputChange(event.target.value);
          }}
          className="pr-16"
        />

        {searchValue ? (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          >
            Clear
          </button>
        ) : null}

        {shouldShowResults ? (
          <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
            {searchQuery.isLoading ? (
              <p className="px-4 py-3 text-sm text-slate-600">Searching employees...</p>
            ) : results.length ? (
              <ul className="max-h-72 overflow-y-auto py-1">
                {results.map((user) => {
                  const primary = getUserPrimaryLabel(user);

                  return (
                    <li key={user.id}>
                      <button
                        type="button"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => handleSelect(user)}
                        className="flex w-full flex-col px-4 py-3 text-left hover:bg-slate-50"
                      >
                        <span className="text-sm font-semibold text-slate-900">{primary}</span>
                        <span className="text-xs text-slate-500">{user.email}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="px-4 py-3 text-sm text-slate-600">No employees found</p>
            )}
          </div>
        ) : null}
      </div>

      <p className="text-xs text-slate-500">
        Type a name or email to search. Results are loaded on demand.
      </p>
    </div>
  );
};

export default AsyncUserSearchDropdown;

import { useQuery } from '@tanstack/react-query';

import { getLeaveLedger } from '../services/leaveLedgerService';
import { searchUsers } from '../services/userService';
import type { LeaveLedgerEntry, PaginatedResponse, Role } from '../types';

interface UseLeaveLedgerParams {
  role: Role | null;
  month: string;
  userId?: string;
  page?: number;
  size?: number;
}

interface UseUserSearchParams {
  query: string;
  enabled?: boolean;
}

const hasLeaveLedgerAccess = (role: Role | null) =>
  role === 'ADMIN' || role === 'HR' || role === 'EMPLOYEE';

export const useLeaveLedger = ({
  role,
  month,
  userId,
  page = 0,
  size = 20,
}: UseLeaveLedgerParams) =>
  useQuery({
    queryKey: ['leave-ledger', role, month, userId ?? null, page, size],
    queryFn: () =>
      getLeaveLedger({
        month,
        userId,
        page,
        size,
      }),
    enabled: hasLeaveLedgerAccess(role) && Boolean(month),
    placeholderData: (previousData?: PaginatedResponse<LeaveLedgerEntry>) => previousData,
  });

export const useUserSearch = ({ query, enabled = true }: UseUserSearchParams) => {
  const trimmedQuery = query.trim();

  return useQuery({
    queryKey: ['users', 'search', trimmedQuery],
    queryFn: () => searchUsers(trimmedQuery),
    enabled: enabled && Boolean(trimmedQuery),
  });
};

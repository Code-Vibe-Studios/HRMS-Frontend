import type { LeaveBalance, LeaveType } from '../types';

export type LeaveBalanceDisplayState = 'ready' | 'not_initialized' | 'partial';

export interface LeaveBalanceDisplayItem {
  key: string;
  label: string;
  total?: number;
  used?: number;
  remaining?: number;
  exceedsPolicyLimit: boolean;
  state: LeaveBalanceDisplayState;
}

export const normalizeLeaveLabel = (value: string | null | undefined) =>
  (value ?? '').trim().toLowerCase();

export const hasCompleteLeaveBalance = (
  balance: LeaveBalance | null | undefined,
): balance is LeaveBalance =>
  Boolean(
    balance &&
      typeof balance.total === 'number' &&
      Number.isFinite(balance.total) &&
      typeof balance.used === 'number' &&
      Number.isFinite(balance.used) &&
      typeof balance.remaining === 'number' &&
      Number.isFinite(balance.remaining),
  );

export const hasExceededLeavePolicyLimit = (
  balance: Partial<LeaveBalance> | null | undefined,
) =>
  typeof balance?.total === 'number' &&
  Number.isFinite(balance.total) &&
  typeof balance.used === 'number' &&
  Number.isFinite(balance.used) &&
  typeof balance.remaining === 'number' &&
  Number.isFinite(balance.remaining) &&
  balance.remaining === 0 &&
  balance.used > balance.total;

const getDisplayValue = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined;

const getLeaveBalanceCardKey = (
  balance: Partial<LeaveBalance> | null | undefined,
  fallbackKey: string,
) =>
  balance?.leaveTypeId ||
  normalizeLeaveLabel(balance?.leaveTypeName) ||
  normalizeLeaveLabel(balance?.leaveType) ||
  fallbackKey;

const getLeaveBalanceLabel = (balance: Partial<LeaveBalance> | null | undefined, fallback: string) =>
  balance?.leaveTypeName || balance?.leaveType || fallback;

export const buildLeaveBalanceDisplayItems = ({
  leaveTypes,
  balances,
}: {
  leaveTypes: LeaveType[];
  balances: LeaveBalance[];
}): LeaveBalanceDisplayItem[] => {
  const matchedBalanceIndexes = new Set<number>();
  const displayItems: LeaveBalanceDisplayItem[] = leaveTypes.map(
    (leaveType): LeaveBalanceDisplayItem => {
      const matchingBalanceIndex = balances.findIndex(
        (balance) =>
          balance.leaveTypeId === leaveType.id ||
          normalizeLeaveLabel(balance.leaveTypeName) === normalizeLeaveLabel(leaveType.name) ||
          normalizeLeaveLabel(balance.leaveType) === normalizeLeaveLabel(leaveType.name),
      );
      const matchingBalance = matchingBalanceIndex >= 0 ? balances[matchingBalanceIndex] : null;
      const fallbackKey = leaveType.id || normalizeLeaveLabel(leaveType.name) || 'leave-type';

      if (matchingBalanceIndex >= 0) {
        matchedBalanceIndexes.add(matchingBalanceIndex);
      }

      return {
        key: getLeaveBalanceCardKey(matchingBalance, fallbackKey),
        label: getLeaveBalanceLabel(matchingBalance, leaveType.name),
        total: getDisplayValue(matchingBalance?.total),
        used: getDisplayValue(matchingBalance?.used),
        remaining: getDisplayValue(matchingBalance?.remaining),
        exceedsPolicyLimit: hasExceededLeavePolicyLimit(matchingBalance),
        state: matchingBalance
          ? hasCompleteLeaveBalance(matchingBalance)
            ? 'ready'
            : 'partial'
          : 'not_initialized',
      };
    },
  );

  balances.forEach((balance, index) => {
    if (matchedBalanceIndexes.has(index)) {
      return;
    }

    displayItems.push({
      key: getLeaveBalanceCardKey(balance, `leave-balance-${index}`),
      label: getLeaveBalanceLabel(balance, 'Leave Type'),
      total: getDisplayValue(balance.total),
      used: getDisplayValue(balance.used),
      remaining: getDisplayValue(balance.remaining),
      exceedsPolicyLimit: hasExceededLeavePolicyLimit(balance),
      state: hasCompleteLeaveBalance(balance) ? 'ready' : 'partial',
    });
  });

  return displayItems;
};

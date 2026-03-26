import api from '../api/axios';
import type { LeaveLedgerEntry, LeaveLedgerFilters, PaginatedResponse } from '../types';

interface LeaveLedgerApiEntry {
  id?: string;
  month?: string | null;
  date: string;
  userId?: string;
  userFullName?: string | null;
  fullName?: string | null;
  employeeName?: string | null;
  name?: string | null;
  email?: string | null;
  leaveType?: string | null;
  leaveTypeName?: string | null;
  change?: number | string | null;
  delta?: number | string | null;
  reason?: string | null;
  description?: string | null;
}

const parseLedgerChange = (value: LeaveLedgerApiEntry['change']) => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string') {
    const parsed = Number(value);

    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return 0;
};

const normalizeLeaveLedgerEntry = (
  entry: LeaveLedgerApiEntry,
  index: number,
): LeaveLedgerEntry => ({
  id:
    entry.id ??
    [
      entry.date,
      entry.userId,
      entry.userFullName ?? entry.fullName ?? entry.employeeName,
      entry.leaveTypeName ?? entry.leaveType,
      String(index),
    ]
      .filter(Boolean)
      .join('-'),
  month: entry.month ?? null,
  date: entry.date,
  userId: entry.userId,
  userFullName: entry.userFullName ?? entry.fullName ?? entry.employeeName ?? null,
  fullName: entry.fullName ?? entry.employeeName ?? entry.name ?? null,
  employeeName: entry.employeeName ?? entry.fullName ?? entry.name ?? null,
  name: entry.name ?? null,
  email: entry.email ?? null,
  leaveType: entry.leaveType ?? null,
  leaveTypeName: entry.leaveTypeName ?? entry.leaveType ?? null,
  change: parseLedgerChange(entry.change ?? entry.delta ?? 0),
  reason: entry.reason ?? null,
  description: entry.description ?? null,
});

const normalizeLeaveLedgerResponse = (
  data: PaginatedResponse<LeaveLedgerApiEntry>,
): PaginatedResponse<LeaveLedgerEntry> => ({
  page: data.page ?? data.number ?? data.pageable?.pageNumber ?? 0,
  number: data.number ?? data.page ?? data.pageable?.pageNumber ?? 0,
  size: data.size ?? data.pageable?.pageSize ?? 20,
  totalElements: data.totalElements ?? 0,
  totalPages: data.totalPages ?? 0,
  pageable: data.pageable,
  first: data.first,
  last: data.last,
  numberOfElements: data.numberOfElements,
  empty: data.empty,
  content: (data.content ?? []).map(normalizeLeaveLedgerEntry),
});

export const getMyLeaveLedger = async ({
  month,
  page = 0,
  size = 20,
}: LeaveLedgerFilters) => {
  const { data } = await api.get<PaginatedResponse<LeaveLedgerApiEntry>>('/leave-ledger/me', {
    params: {
      month: month.trim() || undefined,
      page,
      size,
    },
  });

  return normalizeLeaveLedgerResponse(data);
};

export const getLeaveLedger = async ({
  month,
  userId,
  page = 0,
  size = 20,
}: LeaveLedgerFilters) => {
  const { data } = await api.get<PaginatedResponse<LeaveLedgerApiEntry>>('/leave-ledger', {
    params: {
      month: month.trim() || undefined,
      userId: userId?.trim() || undefined,
      page,
      size,
    },
  });

  return normalizeLeaveLedgerResponse(data);
};

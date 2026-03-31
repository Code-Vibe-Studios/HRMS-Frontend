import axios from 'axios';

import api from '../api/axios';
import type {
  AttendanceExportFilters,
  AttendanceFilters,
  AttendanceRecord,
  AttendanceReportFilters,
  AttendanceReportSummary,
  DownloadableFile,
  MyAttendanceFilters,
} from '../types';
import { getLocalDateInputValue } from '../utils/date';

type AttendanceApiRecord = AttendanceRecord & {
  clockInTime?: string | null;
  clockOutTime?: string | null;
};

type AttendanceReportApiResponse = {
  month?: string | null;
  fromDate?: string | null;
  toDate?: string | null;
  present?: number;
  presentCount?: number;
  totalPresent?: number;
  halfDay?: number;
  halfDayCount?: number;
  totalHalfDay?: number;
  absent?: number;
  absentCount?: number;
  totalAbsent?: number;
  total?: number;
  totalCount?: number;
  expectedTotal?: number;
  PRESENT?: number;
  HALF_DAY?: number;
  ABSENT?: number;
  summary?: unknown;
  stats?: unknown;
  report?: unknown;
  data?: unknown;
  counts?: unknown;
  records?: unknown;
  items?: unknown;
  content?: unknown;
  results?: unknown;
  effectivePresent?: number;
  userFullName?: string | null;
};

const DEFAULT_ATTENDANCE_EXPORT_FILE_NAME = 'attendance-report.xlsx';

const createEmptyAttendanceReport = (): AttendanceReportSummary => ({
  month: null,
  fromDate: null,
  toDate: null,
  present: 0,
  halfDay: 0,
  absent: 0,
  total: 0,
  effectivePresent: 0,
  userFullName: null,
});

const getOptionalStringValue = (value: unknown) =>
  typeof value === 'string' && value.trim() ? value.trim() : null;

const getReportMonth = (source: Record<string, unknown>) => getOptionalStringValue(source.month);
const getReportFromDate = (source: Record<string, unknown>) =>
  getOptionalStringValue(source.fromDate);
const getReportToDate = (source: Record<string, unknown>) =>
  getOptionalStringValue(source.toDate);

const toNumber = (value: unknown) => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
};

const getSummaryTotal = (summary: AttendanceReportSummary) =>
  summary.total > 0 ? summary.total : summary.present + summary.halfDay + summary.absent;

type AttendanceReportMetricKey = 'present' | 'halfDay' | 'absent' | 'total';

const normalizeReportStatus = (value: string) =>
  value
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');

const statusToSummaryKey: Record<string, AttendanceReportMetricKey> = {
  PRESENT: 'present',
  COMPLETED: 'present',
  CLOCKED_IN: 'present',
  HALF_DAY: 'halfDay',
  HALFDAY: 'halfDay',
  ABSENT: 'absent',
};

const readSummaryKeys = (
  source: Record<string, unknown>,
): AttendanceReportSummary | null => {
  const keyMap: Record<AttendanceReportMetricKey, string[]> = {
    present: ['present', 'presentCount', 'totalPresent', 'PRESENT', 'present_count'],
    halfDay: [
      'halfDay',
      'halfDayCount',
      'totalHalfDay',
      'HALF_DAY',
      'half_day',
      'halfday',
      'halfdayCount',
    ],
    absent: ['absent', 'absentCount', 'totalAbsent', 'ABSENT', 'absent_count'],
    total: ['total', 'totalCount', 'expectedTotal', 'TOTAL', 'total_count'],
  };

  const summary = createEmptyAttendanceReport();
  let matched = false;

  (Object.keys(keyMap) as AttendanceReportMetricKey[]).forEach((summaryKey) => {
    keyMap[summaryKey].forEach((candidateKey) => {
      if (matched && summary[summaryKey] > 0) {
        return;
      }

      const numericValue = toNumber(source[candidateKey]);
      if (numericValue !== null) {
        summary[summaryKey] = numericValue;
        matched = true;
      }
    });
  });

  if (!matched) {
    return null;
  }

  summary.effectivePresent =
    toNumber(source.effectivePresent) ?? summary.present + (summary.halfDay * 0.5);
  summary.userFullName = getOptionalStringValue(source.userFullName);
  summary.month = getReportMonth(source);
  summary.fromDate = getReportFromDate(source);
  summary.toDate = getReportToDate(source);

  return summary;
};

const countStatusEntries = (entries: unknown[]): AttendanceReportSummary | null => {
  const summary = createEmptyAttendanceReport();
  let matched = false;

  entries.forEach((entry) => {
    if (!entry || typeof entry !== 'object') {
      return;
    }

    const bucket = entry as Record<string, unknown>;
    const statusCandidate =
      typeof bucket.status === 'string'
        ? bucket.status
        : typeof bucket.name === 'string'
          ? bucket.name
          : typeof bucket.label === 'string'
            ? bucket.label
            : typeof bucket.key === 'string'
              ? bucket.key
              : null;

    if (!statusCandidate) {
      return;
    }

    const normalizedStatus = normalizeReportStatus(statusCandidate);
    const summaryKey = statusToSummaryKey[normalizedStatus];
    if (!summaryKey) {
      return;
    }

    const numericValue =
      toNumber(bucket.count) ??
      toNumber(bucket.total) ??
      toNumber(bucket.value) ??
      toNumber(bucket.days) ??
      1;

    summary[summaryKey] += numericValue;
    summary.total += numericValue;
    matched = true;
  });

  if (!matched) {
    return null;
  }

  summary.effectivePresent = summary.present + (summary.halfDay * 0.5);

  return summary;
};

const resolveBetterSummary = (
  baseSummary: AttendanceReportSummary | null,
  candidateSummary: AttendanceReportSummary | null,
) => {
  if (!candidateSummary) {
    return baseSummary;
  }

  if (!baseSummary) {
    return candidateSummary;
  }

  return getSummaryTotal(candidateSummary) > getSummaryTotal(baseSummary)
    ? candidateSummary
    : baseSummary;
};

const normalizeAttendanceReport = (payload: unknown): AttendanceReportSummary => {
  if (!payload) {
    return createEmptyAttendanceReport();
  }

  if (Array.isArray(payload)) {
    return countStatusEntries(payload) ?? createEmptyAttendanceReport();
  }

  if (typeof payload !== 'object') {
    return createEmptyAttendanceReport();
  }

  const source = payload as Record<string, unknown>;
  const month = getReportMonth(source);
  const fromDate = getReportFromDate(source);
  const toDate = getReportToDate(source);
  let summary = readSummaryKeys(source);

  const nestedCandidateKeys = [
    'summary',
    'stats',
    'report',
    'data',
    'counts',
    'records',
    'items',
    'content',
    'results',
  ];

  nestedCandidateKeys.forEach((key) => {
    if (!(key in source)) {
      return;
    }

    summary = resolveBetterSummary(summary, normalizeAttendanceReport(source[key]));
  });

  if (summary) {
    return {
      ...summary,
      month: summary.month ?? month,
      fromDate: summary.fromDate ?? fromDate,
      toDate: summary.toDate ?? toDate,
    };
  }

  const objectValues = Object.values(source);
  const derivedSummary = objectValues.reduce<AttendanceReportSummary | null>(
    (currentSummary, value) =>
      resolveBetterSummary(currentSummary, normalizeAttendanceReport(value)),
    null,
  );

  if (derivedSummary) {
    return {
      ...derivedSummary,
      month: derivedSummary.month ?? month,
      fromDate: derivedSummary.fromDate ?? fromDate,
      toDate: derivedSummary.toDate ?? toDate,
    };
  }

  return createEmptyAttendanceReport();
};

export const normalizeAttendanceRecord = (
  record: AttendanceApiRecord | null | undefined,
): AttendanceRecord | null => {
  if (!record) {
    return null;
  }

  return {
    ...record,
    clockIn: record.clockIn ?? record.clockInTime ?? null,
    clockOut: record.clockOut ?? record.clockOutTime ?? null,
  };
};

const normalizeAttendanceRecords = (records: AttendanceApiRecord[]) =>
  records
    .map((record) => normalizeAttendanceRecord(record))
    .filter((record): record is AttendanceRecord => Boolean(record));

const getFileNameFromContentDisposition = (headerValue?: string | null) => {
  if (!headerValue) {
    return null;
  }

  const utf8Match = headerValue.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]).replace(/"/g, '');
    } catch {
      return utf8Match[1].replace(/"/g, '');
    }
  }

  const filenameMatch = headerValue.match(/filename="?([^"]+)"?/i);
  return filenameMatch?.[1]?.trim() || null;
};

export const getMyAttendance = async (filters: MyAttendanceFilters = {}) => {
  const { data } = await api.get<AttendanceApiRecord[]>('/attendance/me', {
    params: {
      ...(filters.fromDate ? { fromDate: filters.fromDate } : {}),
      ...(filters.toDate ? { toDate: filters.toDate } : {}),
    },
  });

  return normalizeAttendanceRecords(data);
};

export const getTodayAttendance = async () => {
  try {
    const { data } = await api.get<AttendanceApiRecord | null>('/attendance/me/today');
    return normalizeAttendanceRecord(data);
  } catch (error) {
    if (!axios.isAxiosError(error) || error.response?.status !== 404) {
      throw error;
    }

    const today = getLocalDateInputValue();
    const records = await getMyAttendance({
      fromDate: today,
      toDate: today,
    });

    return (
      records.find(
        (record) => record.date === today || record.date.startsWith(`${today}T`),
      ) ?? null
    );
  }
};

export const clockIn = async () => {
  const { data } = await api.post<AttendanceApiRecord>('/attendance/clock-in');
  return normalizeAttendanceRecord(data);
};

export const clockOut = async () => {
  const { data } = await api.post<AttendanceApiRecord>('/attendance/clock-out');
  return normalizeAttendanceRecord(data);
};

export const getAttendanceRecords = async (filters: AttendanceFilters = {}) => {
  const { data } = await api.get<AttendanceApiRecord[]>('/attendance', {
    params: {
      ...(filters.date ? { date: filters.date } : {}),
      ...(filters.userId ? { userId: filters.userId } : {}),
    },
  });

  return normalizeAttendanceRecords(data);
};

export const getAttendanceReport = async (
  filters: AttendanceReportFilters,
): Promise<AttendanceReportSummary> => {
  const { data } = await api.get<AttendanceReportApiResponse | unknown[]>('/attendance/report', {
    params: {
      fromDate: filters.fromDate,
      toDate: filters.toDate,
      ...(filters.userId ? { userId: filters.userId } : {}),
    },
  });

  return normalizeAttendanceReport(data);
};

export const exportAttendanceReport = async (
  filters: AttendanceExportFilters,
): Promise<DownloadableFile> => {
  const response = await api.post<Blob>('/attendance/export', filters, {
    responseType: 'blob',
  });

  return {
    blob: response.data,
    fileName:
      getFileNameFromContentDisposition(response.headers['content-disposition']) ??
      DEFAULT_ATTENDANCE_EXPORT_FILE_NAME,
  };
};

const getAttendanceSummary = async (path: string) => {
  const { data } = await api.get<AttendanceReportApiResponse | unknown[]>(path);
  return normalizeAttendanceReport(data);
};

export const getMyMonthlyAttendance = async () =>
  getAttendanceSummary('/attendance/me/monthly');

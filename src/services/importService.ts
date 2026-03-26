import axios from 'axios';

import api from '../api/axios';
import type {
  DownloadableFile,
  ImportBatchErrorResponse,
  ImportBatchStatus,
  ImportBatchStatusResponse,
} from '../types';

const DEFAULT_TEMPLATE_FILE_NAME = 'bulk-import-template.xlsx';
const DEFAULT_ERROR_REPORT_FILE_NAME = 'bulk-import-errors.csv';
const IMPORT_BATCH_STATUSES: ImportBatchStatus[] = [
  'VALIDATING',
  'PROCESSING_USERS',
  'PROCESSING_ATTENDANCE',
  'PROCESSING_LEAVE_LEDGER',
  'RECONCILING',
  'COMPLETED',
  'FAILED',
];

const toRecord = (value: unknown): Record<string, unknown> | null => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
};

const getStringValue = (...values: unknown[]) => {
  for (const value of values) {
    if (typeof value !== 'string') {
      continue;
    }

    const trimmedValue = value.trim();
    if (trimmedValue) {
      return trimmedValue;
    }
  }

  return null;
};

const getNumberValue = (...values: unknown[]) => {
  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }

    if (typeof value === 'string' && value.trim()) {
      const parsedValue = Number(value);

      if (Number.isFinite(parsedValue)) {
        return parsedValue;
      }
    }
  }

  return null;
};

const isImportBatchStatus = (value: unknown): value is ImportBatchStatus =>
  typeof value === 'string' && IMPORT_BATCH_STATUSES.includes(value as ImportBatchStatus);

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

const isImportBatchStatusPayload = (
  value: unknown,
): value is Partial<ImportBatchStatusResponse> => {
  const record = toRecord(value);

  return Boolean(
    record &&
      getStringValue(record.batchId) &&
      isImportBatchStatus(record.status) &&
      Array.isArray(record.errors),
  );
};

const normalizeImportBatchError = (
  value: unknown,
  index: number,
): ImportBatchErrorResponse => {
  const record = toRecord(value) ?? {};

  return {
    stage: isImportBatchStatus(record.stage) ? record.stage : 'FAILED',
    rowNumber: getNumberValue(record.rowNumber, record.row, index + 1) ?? index + 1,
    message:
      getStringValue(record.message, record.error, record.reason) ??
      'Import failed for this row.',
  };
};

const normalizeImportBatchStatusResponse = (
  value: unknown,
  fallbackFileName?: string,
): ImportBatchStatusResponse => {
  const record = toRecord(value) ?? {};
  const errorsSource = Array.isArray(record.errors) ? record.errors : [];
  const normalizedErrors = errorsSource.map((error, index) =>
    normalizeImportBatchError(error, index),
  );
  const errorCount =
    getNumberValue(record.errorCount, record.failedCount, record.errorsCount) ??
    normalizedErrors.length;

  return {
    batchId: getStringValue(record.batchId) ?? '',
    fileName: getStringValue(record.fileName) ?? fallbackFileName ?? 'bulk-import.xlsx',
    status: isImportBatchStatus(record.status) ? record.status : 'FAILED',
    uploadedAt: getStringValue(record.uploadedAt),
    completedAt: getStringValue(record.completedAt),
    totalRows: getNumberValue(record.totalRows, record.rowCount) ?? 0,
    uniqueUserCount: getNumberValue(record.uniqueUserCount) ?? 0,
    createdUserCount: getNumberValue(record.createdUserCount) ?? 0,
    reusedUserCount: getNumberValue(record.reusedUserCount) ?? 0,
    attendanceRecordCount: getNumberValue(record.attendanceRecordCount) ?? 0,
    leaveLedgerRecordCount: getNumberValue(record.leaveLedgerRecordCount) ?? 0,
    errorCount: Math.max(errorCount, normalizedErrors.length),
    failureMessage: getStringValue(record.failureMessage),
    errors: normalizedErrors,
  };
};

const escapeCsvValue = (value: string | number | null) => {
  if (value === null) {
    return '""';
  }

  const stringValue = String(value).replace(/"/g, '""');
  return `"${stringValue}"`;
};

const buildErrorReportFileName = (fileName: string) => {
  if (fileName.toLowerCase().endsWith('.xlsx')) {
    return `${fileName.slice(0, -5)}-errors.csv`;
  }

  return `${fileName}-errors.csv`;
};

export const downloadImportTemplate = async (): Promise<DownloadableFile> => {
  const response = await api.get<Blob>('/import/template', {
    responseType: 'blob',
  });

  return {
    blob: response.data,
    fileName:
      getFileNameFromContentDisposition(response.headers['content-disposition']) ??
      DEFAULT_TEMPLATE_FILE_NAME,
  };
};

export const uploadBulkImport = async (
  file: File,
): Promise<ImportBatchStatusResponse> => {
  try {
    const { data } = await api.postForm<unknown>('/import/bulk', {
      file,
    });

    return normalizeImportBatchStatusResponse(data, file.name);
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 400) {
      const payload = error.response.data;

      if (isImportBatchStatusPayload(payload)) {
        return normalizeImportBatchStatusResponse(payload, file.name);
      }
    }

    throw error;
  }
};

export const getImportBatchStatus = async (
  batchId: string,
): Promise<ImportBatchStatusResponse> => {
  const { data } = await api.get<unknown>(`/import/status/${batchId}`);
  return normalizeImportBatchStatusResponse(data);
};

export const buildImportBatchErrorReportFile = (
  result: ImportBatchStatusResponse,
): DownloadableFile => {
  const headerRow = ['Stage', 'Row Number', 'Message'];
  const dataRows =
    result.errors.length > 0
      ? result.errors.map((error) => [error.stage, error.rowNumber, error.message])
      : [
          [
            result.status,
            null,
            result.failureMessage ?? 'Import failed without row-level error details.',
          ],
        ];

  const csvContent = [headerRow, ...dataRows]
    .map((row) => row.map((value) => escapeCsvValue(value)).join(','))
    .join('\n');

  return {
    blob: new Blob([csvContent], { type: 'text/csv;charset=utf-8' }),
    fileName:
      result.fileName ? buildErrorReportFileName(result.fileName) : DEFAULT_ERROR_REPORT_FILE_NAME,
  };
};

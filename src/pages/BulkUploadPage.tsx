import type { ChangeEvent } from 'react';
import { useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import Table from '../components/Table';
import {
  buildImportBatchErrorReportFile,
  downloadImportTemplate,
  getImportBatchStatus,
  uploadBulkImport,
} from '../services/importService';
import type {
  DownloadableFile,
  ImportBatchErrorResponse,
  ImportBatchStatus,
  ImportBatchStatusResponse,
} from '../types';
import { getErrorMessage } from '../utils/error';

interface BatchErrorTableRow extends ImportBatchErrorResponse {
  key: string;
}

const uploadFlowSteps = [
  'Download template',
  'Fill data',
  'Upload',
  'View results',
] as const;

const expectedColumns = [
  'fullName',
  'email',
  'joiningDate',
  'role',
  'designation',
  'month',
  'present',
  'absent',
  'halfDay',
  'total',
] as const;

const acceptedExcelMimeTypes = new Set([
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/octet-stream',
]);

const statusClasses: Record<ImportBatchStatus, string> = {
  VALIDATING: 'bg-amber-100 text-amber-800',
  PROCESSING_USERS: 'bg-sky-100 text-sky-800',
  PROCESSING_ATTENDANCE: 'bg-cyan-100 text-cyan-800',
  PROCESSING_LEAVE_LEDGER: 'bg-indigo-100 text-indigo-800',
  RECONCILING: 'bg-violet-100 text-violet-800',
  COMPLETED: 'bg-emerald-100 text-emerald-800',
  FAILED: 'bg-rose-100 text-rose-800',
};

const isValidXlsxFile = (file: File) => {
  if (!file.name.toLowerCase().endsWith('.xlsx')) {
    return false;
  }

  return !file.type || acceptedExcelMimeTypes.has(file.type);
};

const saveDownloadedFile = ({ blob, fileName }: DownloadableFile) => {
  const objectUrl = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');

  anchor.href = objectUrl;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(() => {
    window.URL.revokeObjectURL(objectUrl);
  }, 0);
};

const formatImportBatchStatus = (status: ImportBatchStatus) =>
  status
    .toLowerCase()
    .split('_')
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(' ');

const formatDateTime = (value: string | null) => {
  if (!value) {
    return '--';
  }

  const parsedValue = new Date(value);

  if (Number.isNaN(parsedValue.getTime())) {
    return value;
  }

  return parsedValue.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
};

const getSuccessfulRowCount = (result: ImportBatchStatusResponse) =>
  Math.max(result.totalRows - result.errorCount, 0);

const isImportBatchRunning = (status: ImportBatchStatus) =>
  status !== 'COMPLETED' && status !== 'FAILED';

const getUploadToastConfig = (result: ImportBatchStatusResponse) => {
  if (result.status === 'FAILED' || result.errorCount > 0) {
    return {
      message: 'Bulk upload finished with row-level errors.',
      tone: 'error' as const,
    };
  }

  return {
    message: 'Bulk upload completed successfully.',
    tone: 'success' as const,
  };
};

const BulkUploadPage = () => {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploadErrorMessage, setUploadErrorMessage] = useState<string | null>(null);
  const [uploadResult, setUploadResult] = useState<ImportBatchStatusResponse | null>(null);
  const [lastUploadedFileName, setLastUploadedFileName] = useState<string | null>(null);

  const templateDownloadMutation = useMutation({
    mutationFn: downloadImportTemplate,
    onSuccess: (file) => {
      saveDownloadedFile(file);
      toast.success('Sample Excel download started.');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const uploadMutation = useMutation({
    mutationFn: uploadBulkImport,
    onSuccess: async (result, file) => {
      setUploadErrorMessage(null);
      setUploadResult(result);
      setLastUploadedFileName(result.fileName || file.name);

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['users'] }),
        queryClient.invalidateQueries({ queryKey: ['attendance-report'] }),
        queryClient.invalidateQueries({ queryKey: ['todayAttendance'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['leaves'] }),
        queryClient.invalidateQueries({ queryKey: ['leave-balance'] }),
        queryClient.invalidateQueries({ queryKey: ['leave-ledger'] }),
        queryClient.invalidateQueries({ queryKey: ['leave-assignees'] }),
      ]);

      const toastConfig = getUploadToastConfig(result);
      if (toastConfig.tone === 'error') {
        toast.error(toastConfig.message);
      } else {
        toast.success(toastConfig.message);
      }
    },
    onError: (error) => {
      const message = getErrorMessage(error);
      setUploadResult(null);
      setUploadErrorMessage(message);
      toast.error(message);
    },
  });

  const refreshStatusMutation = useMutation({
    mutationFn: getImportBatchStatus,
    onSuccess: (result) => {
      setUploadResult(result);
      setUploadErrorMessage(null);
      setLastUploadedFileName(result.fileName);
      toast.success(`Batch status refreshed: ${formatImportBatchStatus(result.status)}.`);
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;

    setUploadResult(null);
    setUploadErrorMessage(null);

    if (!file) {
      setSelectedFile(null);
      setFileError(null);
      return;
    }

    if (!isValidXlsxFile(file)) {
      setSelectedFile(null);
      setFileError('Only .xlsx files are supported for bulk upload.');
      event.target.value = '';
      return;
    }

    setSelectedFile(file);
    setFileError(null);
  };

  const clearSelectedFile = () => {
    setSelectedFile(null);
    setFileError(null);
    setUploadErrorMessage(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleUpload = () => {
    if (!selectedFile) {
      setFileError('Select a valid .xlsx file before uploading.');
      return;
    }

    setFileError(null);
    setUploadErrorMessage(null);
    setUploadResult(null);
    uploadMutation.mutate(selectedFile);
  };

  const handleDownloadErrorReport = () => {
    if (!uploadResult || uploadResult.errorCount === 0) {
      return;
    }

    saveDownloadedFile(buildImportBatchErrorReportFile(uploadResult));
    toast.success('Error report download started.');
  };

  const handleRefreshStatus = () => {
    if (!uploadResult?.batchId) {
      return;
    }

    refreshStatusMutation.mutate(uploadResult.batchId);
  };

  const errorRows: BatchErrorTableRow[] =
    uploadResult?.errors.map((error, index) => ({
      ...error,
      key: `${error.stage}-${error.rowNumber}-${index}`,
    })) ?? [];

  const errorColumns = [
    {
      key: 'stage',
      header: 'Stage',
      render: (row: BatchErrorTableRow) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClasses[row.stage]}`}
        >
          {formatImportBatchStatus(row.stage)}
        </span>
      ),
    },
    {
      key: 'rowNumber',
      header: 'Row',
      render: (row: BatchErrorTableRow) => (
        <span className="font-medium text-slate-900">{row.rowNumber}</span>
      ),
    },
    {
      key: 'message',
      header: 'Message',
      render: (row: BatchErrorTableRow) => row.message,
    },
  ];

  return (
    <section className="space-y-6">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Bulk Upload</h2>
            <p className="mt-1 text-sm text-slate-600">
              Upload a single Excel workbook to onboard users, attendance, and leave
              summary data.
            </p>
          </div>

          <span className="inline-flex rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-white">
            Admin Only
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-600">
            Workflow
          </p>

          <div className="mt-4 grid gap-3 md:grid-cols-4">
            {uploadFlowSteps.map((step, index) => (
              <div
                key={step}
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Step {index + 1}
                </p>
                <p className="mt-2 text-sm font-medium text-slate-900">{step}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">
            Upload Notes
          </p>
          <p className="mt-3 text-sm font-medium text-amber-950">
            Max 100 users per upload.
          </p>
          <p className="mt-1 text-sm font-medium text-amber-950">
            Duplicate emails are not allowed.
          </p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.25fr)]">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900">Download Template</h3>
          <p className="mt-2 text-sm text-slate-600">
            Download the backend-generated sample workbook before preparing onboarding
            data.
          </p>

          <button
            type="button"
            onClick={() => templateDownloadMutation.mutate()}
            disabled={templateDownloadMutation.isPending}
            className="mt-5 inline-flex items-center justify-center rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {templateDownloadMutation.isPending ? (
              <>
                <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                Downloading...
              </>
            ) : (
              'Download Sample Excel'
            )}
          </button>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Upload File</h3>
              <p className="mt-2 text-sm text-slate-600">
                Upload one `.xlsx` file. The frontend only validates the file type;
                the backend handles all Excel processing.
              </p>
            </div>

            {selectedFile ? (
              <button
                type="button"
                onClick={clearSelectedFile}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                Clear
              </button>
            ) : null}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={handleFileChange}
            className="sr-only"
          />

          <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5">
            <p className="text-sm font-medium text-slate-900">Accepted file type: `.xlsx`</p>
            <p className="mt-1 text-sm text-slate-600">
              Required columns must match the import template exactly.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {expectedColumns.map((column) => (
                <span
                  key={column}
                  className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200"
                >
                  {column}
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Select Excel File
            </button>

            <div className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Selected File
              </p>
              <p className="mt-2 text-sm font-medium text-slate-900">
                {selectedFile ? selectedFile.name : 'No file selected yet.'}
              </p>
            </div>

            {fileError ? (
              <p className="mt-3 text-sm font-medium text-rose-600">{fileError}</p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={handleUpload}
            disabled={!selectedFile || uploadMutation.isPending}
            className="mt-5 inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-950 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {uploadMutation.isPending ? (
              <>
                <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                Uploading...
              </>
            ) : (
              'Upload File'
            )}
          </button>
        </section>
      </div>

      <section
        aria-live="polite"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Upload Status</h3>
            <p className="mt-2 text-sm text-slate-600">
              Review the current import batch, processed counts, and any row-level
              validation errors returned by the backend.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {lastUploadedFileName ? (
              <div className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                Last uploaded file:{' '}
                <span className="font-medium text-slate-900">{lastUploadedFileName}</span>
              </div>
            ) : null}

            {uploadResult ? (
              <button
                type="button"
                onClick={handleRefreshStatus}
                disabled={refreshStatusMutation.isPending}
                className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {refreshStatusMutation.isPending ? (
                  <>
                    <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700" />
                    Refreshing...
                  </>
                ) : (
                  'Refresh Status'
                )}
              </button>
            ) : null}
          </div>
        </div>

        {uploadMutation.isPending ? (
          <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
            <span className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-teal-600" />
            <p className="mt-4 text-sm font-medium text-slate-900">Upload in progress</p>
            <p className="mt-1 text-sm text-slate-600">
              Please wait while the backend validates the workbook and processes the
              import batch.
            </p>
          </div>
        ) : uploadErrorMessage ? (
          <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
            {uploadErrorMessage}
          </div>
        ) : uploadResult ? (
          <div className="mt-5 space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Import Batch
                  </p>
                  <h4 className="mt-2 text-base font-semibold text-slate-900">
                    {uploadResult.fileName}
                  </h4>
                </div>

                <span
                  className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] ${statusClasses[uploadResult.status]}`}
                >
                  {formatImportBatchStatus(uploadResult.status)}
                </span>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                    Batch ID
                  </p>
                  <p className="mt-2 break-all text-sm font-medium text-slate-900">
                    {uploadResult.batchId}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                    Uploaded At
                  </p>
                  <p className="mt-2 text-sm font-medium text-slate-900">
                    {formatDateTime(uploadResult.uploadedAt)}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                    Completed At
                  </p>
                  <p className="mt-2 text-sm font-medium text-slate-900">
                    {formatDateTime(uploadResult.completedAt)}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                    Processing Mode
                  </p>
                  <p className="mt-2 text-sm font-medium text-slate-900">
                    Synchronous request batch
                  </p>
                </div>
              </div>

              {uploadResult.failureMessage ? (
                <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  {uploadResult.failureMessage}
                </div>
              ) : null}

              {isImportBatchRunning(uploadResult.status) ? (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  This batch is still running. Use refresh status to fetch the latest
                  progress from `/import/status/{'{'}batchId{'}'}`.
                </div>
              ) : null}
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Total Rows Processed
                </p>
                <p className="mt-3 text-3xl font-bold text-slate-900">
                  {uploadResult.totalRows}
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">
                  Success Count
                </p>
                <p className="mt-3 text-3xl font-bold text-emerald-800">
                  {getSuccessfulRowCount(uploadResult)}
                </p>
              </div>

              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose-700">
                  Failure Count
                </p>
                <p className="mt-3 text-3xl font-bold text-rose-800">
                  {uploadResult.errorCount}
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
              <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Unique Users
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {uploadResult.uniqueUserCount}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Created Users
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {uploadResult.createdUserCount}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Reused Users
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {uploadResult.reusedUserCount}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Attendance Records
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {uploadResult.attendanceRecordCount}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Leave Ledger Records
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {uploadResult.leaveLedgerRecordCount}
                </p>
              </div>
            </div>

            {uploadResult.errorCount > 0 ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="text-base font-semibold text-slate-900">Failed Rows</h4>
                    <p className="mt-1 text-sm text-slate-600">
                      Row-level validation results returned by the import batch.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleDownloadErrorReport}
                    className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                  >
                    Download Error Report
                  </button>
                </div>

                {errorRows.length > 0 ? (
                  <Table
                    columns={errorColumns}
                    data={errorRows}
                    rowKey={(row) => row.key}
                    emptyMessage="No row-level errors were returned by the backend."
                  />
                ) : (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-800">
                    The batch reported failures, but it did not include row-level error
                    entries. Use the downloaded error report for the failure summary.
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-800">
                The import completed without row-level errors.
              </div>
            )}
          </div>
        ) : (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
            <p className="text-sm font-medium text-slate-900">
              No upload has been processed yet.
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Download the template, fill the workbook, upload the file, and review the
              batch status here.
            </p>
          </div>
        )}
      </section>
    </section>
  );
};

export default BulkUploadPage;

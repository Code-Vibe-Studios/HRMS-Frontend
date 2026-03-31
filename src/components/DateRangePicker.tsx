interface DateRangePickerProps {
  idPrefix: string;
  fromDate: string;
  toDate: string;
  onFromDateChange: (value: string) => void;
  onToDateChange: (value: string) => void;
  disabled?: boolean;
  error?: string | null;
  helperText?: string;
}

const DateRangePicker = ({
  idPrefix,
  fromDate,
  toDate,
  onFromDateChange,
  onToDateChange,
  disabled = false,
  error = null,
  helperText = 'Filters update automatically when the date range changes.',
}: DateRangePickerProps) => {
  const resolvedHelperText = error || helperText;

  return (
    <div className="space-y-1">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <label
            className="block text-sm font-medium text-slate-700"
            htmlFor={`${idPrefix}-from-date`}
          >
            From Date
          </label>
          <input
            id={`${idPrefix}-from-date`}
            type="date"
            value={fromDate}
            max={toDate || undefined}
            disabled={disabled}
            aria-invalid={Boolean(error)}
            onChange={(event) => onFromDateChange(event.target.value)}
          />
        </div>

        <div className="space-y-1">
          <label
            className="block text-sm font-medium text-slate-700"
            htmlFor={`${idPrefix}-to-date`}
          >
            To Date
          </label>
          <input
            id={`${idPrefix}-to-date`}
            type="date"
            value={toDate}
            min={fromDate || undefined}
            disabled={disabled}
            aria-invalid={Boolean(error)}
            onChange={(event) => onToDateChange(event.target.value)}
          />
        </div>
      </div>

      <p className={`text-xs ${error ? 'text-rose-600' : 'text-slate-500'}`}>
        {resolvedHelperText}
      </p>
    </div>
  );
};

export default DateRangePicker;

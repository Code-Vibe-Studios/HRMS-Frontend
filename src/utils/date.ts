const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_ONLY_PATTERN = /^\d{4}-\d{2}$/;
const TIME_ONLY_PATTERN = /^(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/;

const parseDateValue = (value: string) => {
  if (DATE_ONLY_PATTERN.test(value)) {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed;
};

const parseTimeValue = (value: string) => {
  const timeMatch = TIME_ONLY_PATTERN.exec(value);

  if (timeMatch) {
    const [, hours, minutes, seconds = '0'] = timeMatch;
    const parsed = new Date();
    parsed.setHours(Number(hours), Number(minutes), Number(seconds), 0);
    return parsed;
  }

  return parseDateValue(value);
};

const formatHoursAndMinutes = (value: Date) =>
  `${String(value.getHours()).padStart(2, '0')}:${String(value.getMinutes()).padStart(2, '0')}`;

export const getLocalDateInputValue = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

export const getStartOfMonthInputValue = (date = new Date()) =>
  getLocalDateInputValue(new Date(date.getFullYear(), date.getMonth(), 1));

export const addYearsToDateInputValue = (value: string, years: number) => {
  if (!DATE_ONLY_PATTERN.test(value)) {
    return null;
  }

  const [year, month, day] = value.split('-').map(Number);
  const targetYear = year + years;
  const maxDayInTargetMonth = new Date(targetYear, month, 0).getDate();
  const targetDay = Math.min(day, maxDayInTargetMonth);

  return `${targetYear}-${String(month).padStart(2, '0')}-${String(targetDay).padStart(2, '0')}`;
};

export const getMonthInputValue = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');

  return `${year}-${month}`;
};

export const getMonthDateRange = (monthValue: string) => {
  if (!MONTH_ONLY_PATTERN.test(monthValue)) {
    return null;
  }

  const [year, month] = monthValue.split('-').map(Number);
  const fromDate = new Date(year, month - 1, 1);
  const toDate = new Date(year, month, 0);

  return {
    fromDate: getLocalDateInputValue(fromDate),
    toDate: getLocalDateInputValue(toDate),
  };
};

export const formatMonthLabel = (value: string) => {
  if (!MONTH_ONLY_PATTERN.test(value)) {
    return value;
  }

  const [year, month] = value.split('-').map(Number);

  return new Date(year, month - 1, 1).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
  });
};

export const formatDate = (value: string) => {
  const parsed = parseDateValue(value);

  if (!parsed) {
    return value;
  }

  return parsed.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
};

export const formatUtcDate = (value: string) => {
  const parsed = parseDateValue(value);

  if (!parsed) {
    return value;
  }

  return parsed.toLocaleDateString('en-IN', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
};

export const formatTime = (value: string | null | undefined) => {
  if (!value?.trim()) {
    return '--:--';
  }

  const parsed = parseTimeValue(value);

  if (!parsed || Number.isNaN(parsed.getTime())) {
    return '--:--';
  }

  return formatHoursAndMinutes(parsed);
};

export const getWorkedHours = (
  clockIn: string | null | undefined,
  clockOut: string | null | undefined,
) => {
  if (!clockIn || !clockOut) {
    return null;
  }

  const parsedClockIn = parseTimeValue(clockIn);
  const parsedClockOut = parseTimeValue(clockOut);

  if (!parsedClockIn || !parsedClockOut) {
    return null;
  }

  const inTime = parsedClockIn.getTime();
  const outTime = parsedClockOut.getTime();

  if (Number.isNaN(inTime) || Number.isNaN(outTime) || outTime <= inTime) {
    return null;
  }

  const diffHours = (outTime - inTime) / (1000 * 60 * 60);
  return Number(diffHours.toFixed(2));
};

export const getInclusiveDayCount = (fromDate: string, toDate: string) => {
  const from = parseDateValue(fromDate);
  const to = parseDateValue(toDate);

  if (!from || !to || to < from) {
    return 0;
  }

  const normalizedFrom = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const normalizedTo = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  const diffMs = normalizedTo.getTime() - normalizedFrom.getTime();

  return Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1;
};

const CURRENCY_INPUT_REGEX = /^\d+(?:[.,]\d{1,2})?$/;
const DATE_ONLY_REGEX = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const MONTH_REGEX = /^(\d{4})-(0[1-9]|1[0-2])$/;

/**
 * Converts integer minor units (centimes) to a formatted display string, e.g. 6000 -> "60.00 MAD".
 */
export const formatAmountFromMinor = (amountMinor, currency = 'MAD') => {
  if (!Number.isFinite(amountMinor)) {
    return `0.00 ${currency}`;
  }
  const sign = amountMinor < 0 ? '-' : '';
  const abs = Math.abs(Math.round(amountMinor));
  const major = Math.floor(abs / 100);
  const minor = String(abs % 100).padStart(2, '0');
  return `${sign}${major.toLocaleString('en-US')}.${minor} ${currency}`;
};

/**
 * Converts integer minor units to an editable decimal string, e.g. 6050 -> "60.50".
 */
export const minorToInputValue = (amountMinor) => {
  if (!Number.isFinite(amountMinor)) {
    return '';
  }
  const abs = Math.abs(Math.round(amountMinor));
  const major = Math.floor(abs / 100);
  const minor = String(abs % 100).padStart(2, '0');
  return `${major}.${minor}`;
};

/**
 * Parses a decimal MAD string into positive integer centimes without floating-point errors.
 * Returns null if the input is invalid or <= 0.
 */
export const parseAmountToMinor = (rawInput) => {
  if (typeof rawInput !== 'string') {
    return null;
  }
  const trimmed = rawInput.trim();
  if (!CURRENCY_INPUT_REGEX.test(trimmed)) {
    return null;
  }
  const normalized = trimmed.replace(',', '.');
  const [majorPart, minorPart = ''] = normalized.split('.');
  const minorPadded = minorPart.padEnd(2, '0');
  const amountMinor = Number(majorPart) * 100 + Number(minorPadded);
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
    return null;
  }
  return amountMinor;
};

/**
 * Formats an ISO date string as YYYY-MM-DD in UTC (matching backend month-boundary policy).
 */
export const toDateInputValue = (isoDate) => {
  if (!isoDate) {
    const now = new Date();
    const y = now.getUTCFullYear();
    const m = String(now.getUTCMonth() + 1).padStart(2, '0');
    const d = String(now.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }
  const y = parsed.getUTCFullYear();
  const m = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const d = String(parsed.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const formatDisplayDate = (isoDate) => {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return 'Unknown date';
  }
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

export const isValidDateInput = (value) => {
  if (typeof value !== 'string') {
    return false;
  }
  const match = DATE_ONLY_REGEX.exec(value.trim());
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, monthIndex, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === monthIndex &&
    date.getUTCDate() === day
  );
};

export const getCurrentMonthKey = () => {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
};

export const shiftMonthKey = (monthKey, deltaMonths) => {
  const match = MONTH_REGEX.exec(monthKey || '');
  const baseDate = match
    ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1))
    : new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1));
  baseDate.setUTCMonth(baseDate.getUTCMonth() + deltaMonths);
  const y = baseDate.getUTCFullYear();
  const m = String(baseDate.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
};

export const formatMonthLabel = (monthKey) => {
  const match = MONTH_REGEX.exec(monthKey || '');
  if (!match) {
    return 'All months';
  }
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1));
  return date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

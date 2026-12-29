/** 123050 centimes -> "1 230.50 MAD". The API always sends integers in centimes. */
export const formatMoney = (minor, currency = 'MAD') => {
  const [units, cents] = (Math.abs(minor) / 100).toFixed(2).split('.');
  const grouped = units.replace(/\B(?=(\d{3})+$)/g, ' ');
  return `${minor < 0 ? '-' : ''}${grouped}.${cents} ${currency}`;
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];

/** Current month on the user's phone, as "YYYY-MM". */
export const currentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

/** shiftMonth("2026-12", 1) -> "2027-01" */
export const shiftMonth = (month, offset) => {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(Date.UTC(year, monthNumber - 1 + offset, 1)).toISOString().slice(0, 7);
};

/** "2026-12" -> "December 2026" */
export const formatMonth = (month) => {
  const [year, monthNumber] = month.split('-').map(Number);
  return `${MONTHS[monthNumber - 1]} ${year}`;
};

/** "2026-12" -> "Dec" */
export const shortMonth = (month) => MONTHS[Number(month.slice(5, 7)) - 1].slice(0, 3);

/** ISO date -> "24 Dec" (UTC, like the month boundaries of the API) */
export const formatDay = (isoDate) => `${Number(isoDate.slice(8, 10))} ${shortMonth(isoDate)}`;

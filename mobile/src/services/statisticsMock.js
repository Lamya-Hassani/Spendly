import { shiftMonth } from '../utils/format';

// Same shapes as the API, so screens work before the backend is connected.
const categories = [
  { categoryId: 'c1', name: 'Shopping', color: '#F472B6', totalMinor: 45000, transactionCount: 1, percentage: 36.6 },
  { categoryId: 'c2', name: 'Food', color: '#FFB86B', totalMinor: 44050, transactionCount: 2, percentage: 35.8 },
  { categoryId: 'c3', name: 'Education', color: '#34D399', totalMinor: 22000, transactionCount: 1, percentage: 17.9 },
  { categoryId: 'c4', name: 'Transport', color: '#60A5FA', totalMinor: 12000, transactionCount: 2, percentage: 9.8 },
];

export const mockMonthly = (month) => ({
  month,
  currency: 'MAD',
  totalMinor: 123050,
  transactionCount: 6,
  budget: { limitMinor: 200000, remainingMinor: 76950, usedPercentage: 61.5 },
  trend: [0, 75000, 0, 120000, 98000, 123050].map((totalMinor, index) => ({
    month: shiftMonth(month, index - 5),
    totalMinor,
  })),
});

export const mockCategories = (month) => ({ month, currency: 'MAD', totalMinor: 123050, categories });

export const mockTransactions = (month) => [
  { _id: 't1', title: 'Train', amountMinor: 9000, currency: 'MAD', date: `${month}-20T12:00:00.000Z`, category: categories[3] },
  { _id: 't2', title: 'Groceries', amountMinor: 38050, currency: 'MAD', date: `${month}-15T12:00:00.000Z`, category: categories[1] },
  { _id: 't3', title: 'Books', amountMinor: 22000, currency: 'MAD', date: `${month}-12T12:00:00.000Z`, category: categories[2] },
];

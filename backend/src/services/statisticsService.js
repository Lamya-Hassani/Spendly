const mongoose = require('mongoose');

const MONTH_REGEX = /^(\d{4})-(0[1-9]|1[0-2])$/;
const TREND_MONTHS = 6;

// The other modules own the Transaction, Category and Budget models. Reading the
// collections directly keeps this module testable before the branches are merged.
const collection = (name) => mongoose.connection.collection(name);

const formatMonth = (date) => date.toISOString().slice(0, 7);

/** First instant (UTC) of the month located `offset` months away from "YYYY-MM". */
const monthStart = (month, offset = 0) => {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(Date.UTC(year, monthNumber - 1 + offset, 1));
};

/** Returns the requested month, the current one by default, or null if invalid. */
const parseMonth = (value) => {
  if (value === undefined || value === '') return formatMonth(new Date());
  return typeof value === 'string' && MONTH_REGEX.test(value) ? value : null;
};

const percentage = (part, total) => (total > 0 ? Math.round((part / total) * 1000) / 10 : 0);

/**
 * Total of the month, general budget, and totals of the last 6 months.
 */
const getMonthlyStatistics = async (userId, month) => {
  // Aggregation does not convert strings to ObjectId like Mongoose find() does
  const userObjectId = new mongoose.Types.ObjectId(userId);

  const [totals, budget] = await Promise.all([
    collection('transactions')
      .aggregate([
        // First stage, so MongoDB can use the { userId, date } index
        {
          $match: {
            userId: userObjectId,
            date: { $gte: monthStart(month, 1 - TREND_MONTHS), $lt: monthStart(month, 1) },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$date', timezone: 'UTC' } },
            totalMinor: { $sum: '$amountMinor' },
            transactionCount: { $sum: 1 },
          },
        },
      ])
      .toArray(),
    // categoryId: null means the general monthly budget
    collection('budgets').findOne({ userId: userObjectId, month, categoryId: null }),
  ]);

  const totalsByMonth = new Map(totals.map((item) => [item._id, item]));
  // $group returns nothing for months without expenses: fill them with 0
  const trend = Array.from({ length: TREND_MONTHS }, (_, index) => {
    const trendMonth = formatMonth(monthStart(month, index + 1 - TREND_MONTHS));
    return { month: trendMonth, totalMinor: totalsByMonth.get(trendMonth)?.totalMinor || 0 };
  });

  const current = totalsByMonth.get(month) || { totalMinor: 0, transactionCount: 0 };

  return {
    month,
    currency: 'MAD',
    totalMinor: current.totalMinor,
    transactionCount: current.transactionCount,
    budget: budget && {
      limitMinor: budget.limitMinor,
      remainingMinor: budget.limitMinor - current.totalMinor,
      usedPercentage: percentage(current.totalMinor, budget.limitMinor),
    },
    trend,
  };
};

/**
 * Spending of the month grouped by category, highest first.
 */
const getCategoryStatistics = async (userId, month) => {
  const userObjectId = new mongoose.Types.ObjectId(userId);

  const groups = await collection('transactions')
    .aggregate([
      {
        $match: {
          userId: userObjectId,
          date: { $gte: monthStart(month), $lt: monthStart(month, 1) },
        },
      },
      {
        $group: {
          _id: '$categoryId',
          totalMinor: { $sum: '$amountMinor' },
          transactionCount: { $sum: 1 },
        },
      },
      // Join after $group: one lookup per category instead of one per transaction
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          // Only join categories owned by the same user
          pipeline: [{ $match: { userId: userObjectId } }],
          as: 'category',
        },
      },
      // $lookup returns an array; keep the group even if its category is missing
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          categoryId: '$_id',
          name: { $ifNull: ['$category.name', 'Unknown'] },
          color: { $ifNull: ['$category.color', '#94A3B8'] },
          icon: { $ifNull: ['$category.icon', null] },
          totalMinor: 1,
          transactionCount: 1,
        },
      },
      { $sort: { totalMinor: -1, name: 1 } },
    ])
    .toArray();

  const totalMinor = groups.reduce((sum, group) => sum + group.totalMinor, 0);

  return {
    month,
    currency: 'MAD',
    totalMinor,
    categories: groups.map((group) => ({
      ...group,
      percentage: percentage(group.totalMinor, totalMinor),
    })),
  };
};

module.exports = { parseMonth, getMonthlyStatistics, getCategoryStatistics };

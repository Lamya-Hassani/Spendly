const mongoose = require('mongoose');

const MONTH_REGEX = /^(\d{4})-(0[1-9]|1[0-2])$/;
const DATE_ONLY_REGEX = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const CURRENCY_REGEX = /^[A-Z]{3}$/;

const isValidObjectId = (value) => {
  if (!value || typeof value !== 'string') {
    return value instanceof mongoose.Types.ObjectId;
  }
  return (
    mongoose.Types.ObjectId.isValid(value) &&
    String(new mongoose.Types.ObjectId(value)) === value.toLowerCase()
  );
};

const toObjectId = (value) =>
  value instanceof mongoose.Types.ObjectId ? value : new mongoose.Types.ObjectId(value);

/**
 * Returns consistent UTC month boundaries: [YYYY-MM-01T00:00:00.000Z, next-month-01T00:00:00.000Z)
 */
const parseMonthBounds = (monthStr) => {
  if (typeof monthStr !== 'string') {
    return null;
  }
  const match = MONTH_REGEX.exec(monthStr.trim());
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const start = new Date(Date.UTC(year, monthIndex, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, monthIndex + 1, 1, 0, 0, 0, 0));
  return { start, end };
};

/**
 * Parses an ISO date string (or YYYY-MM-DD) into a valid Date object.
 * Date-only strings are normalized to UTC midnight to match the month-boundary policy.
 */
const parseDateValue = (value) => {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value;
  }
  if (typeof value !== 'string' || !value.trim()) {
    return null;
  }
  const trimmed = value.trim();
  const dateOnlyMatch = DATE_ONLY_REGEX.exec(trimmed);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const monthIndex = Number(dateOnlyMatch[2]) - 1;
    const day = Number(dateOnlyMatch[3]);
    const utcDate = new Date(Date.UTC(year, monthIndex, day, 0, 0, 0, 0));
    if (
      utcDate.getUTCFullYear() !== year ||
      utcDate.getUTCMonth() !== monthIndex ||
      utcDate.getUTCDate() !== day
    ) {
      return null;
    }
    return utcDate;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return parsed;
};

/**
 * Checks that the referenced category exists and belongs to the authenticated user.
 * Uses the Mongoose Category model when registered, otherwise queries the `categories`
 * collection directly so this module remains independently testable.
 */
const verifyCategoryOwnership = async (categoryId, userId) => {
  const categoryObjId = toObjectId(categoryId);
  const userObjId = toObjectId(userId);

  if (mongoose.models.Category) {
    const category = await mongoose.models.Category.findOne({
      _id: categoryObjId,
      userId: userObjId,
    }).lean();
    return category;
  }

  if (!mongoose.connection || !mongoose.connection.db) {
    throw new Error('Database connection is not ready');
  }

  const category = await mongoose.connection.db.collection('categories').findOne({
    _id: categoryObjId,
    userId: userObjId,
  });
  return category;
};

/**
 * Attaches lightweight category metadata ({ _id, name, color, icon }) to transaction objects,
 * enforcing that joined categories belong to the authenticated user.
 */
const attachCategoryDetails = async (transactions, userId) => {
  if (!transactions.length) {
    return [];
  }

  const userObjId = toObjectId(userId);
  const uniqueCategoryIds = [
    ...new Map(
      transactions
        .filter((tx) => tx.categoryId)
        .map((tx) => [String(tx.categoryId), toObjectId(String(tx.categoryId))])
    ).values(),
  ];

  let categories = [];
  if (uniqueCategoryIds.length) {
    if (mongoose.models.Category) {
      categories = await mongoose.models.Category.find({
        _id: { $in: uniqueCategoryIds },
        userId: userObjId,
      })
        .select('_id name color icon')
        .lean();
    } else if (mongoose.connection && mongoose.connection.db) {
      categories = await mongoose.connection.db
        .collection('categories')
        .find(
          { _id: { $in: uniqueCategoryIds }, userId: userObjId },
          { projection: { _id: 1, name: 1, color: 1, icon: 1 } }
        )
        .toArray();
    }
  }

  const categoryMap = new Map(categories.map((cat) => [String(cat._id), cat]));

  return transactions.map((tx) => {
    const plain = typeof tx.toObject === 'function' ? tx.toObject() : { ...tx };
    const category = categoryMap.get(String(plain.categoryId)) || null;
    return { ...plain, category };
  });
};

const validateCreateTransaction = (body = {}) => {
  const { categoryId, title, amountMinor, currency, date, description } = body;

  if (!isValidObjectId(categoryId)) {
    return { error: 'Invalid categoryId format' };
  }
  if (typeof title !== 'string' || !title.trim()) {
    return { error: 'title is required and must be a non-empty string' };
  }
  if (title.trim().length > 120) {
    return { error: 'title cannot exceed 120 characters' };
  }
  if (typeof amountMinor !== 'number' || !Number.isInteger(amountMinor) || amountMinor <= 0) {
    return { error: 'amountMinor must be a positive integer in centimes' };
  }

  const parsedDate = parseDateValue(date);
  if (!parsedDate) {
    return { error: 'date is required and must be a valid ISO date' };
  }

  let normalizedCurrency = 'MAD';
  if (currency !== undefined) {
    if (typeof currency !== 'string' || !CURRENCY_REGEX.test(currency.trim().toUpperCase())) {
      return { error: 'currency must be a 3-letter ISO code (e.g., MAD)' };
    }
    normalizedCurrency = currency.trim().toUpperCase();
  }

  let normalizedDescription = '';
  if (description !== undefined) {
    if (typeof description !== 'string') {
      return { error: 'description must be a string' };
    }
    if (description.trim().length > 500) {
      return { error: 'description cannot exceed 500 characters' };
    }
    normalizedDescription = description.trim();
  }

  return {
    data: {
      categoryId: toObjectId(categoryId),
      title: title.trim(),
      amountMinor,
      currency: normalizedCurrency,
      date: parsedDate,
      description: normalizedDescription,
    },
  };
};

const validateUpdateTransaction = (body = {}) => {
  const updates = {};

  if (body.categoryId !== undefined) {
    if (!isValidObjectId(body.categoryId)) {
      return { error: 'Invalid categoryId format' };
    }
    updates.categoryId = toObjectId(body.categoryId);
  }

  if (body.title !== undefined) {
    if (typeof body.title !== 'string' || !body.title.trim()) {
      return { error: 'title must be a non-empty string' };
    }
    if (body.title.trim().length > 120) {
      return { error: 'title cannot exceed 120 characters' };
    }
    updates.title = body.title.trim();
  }

  if (body.amountMinor !== undefined) {
    if (
      typeof body.amountMinor !== 'number' ||
      !Number.isInteger(body.amountMinor) ||
      body.amountMinor <= 0
    ) {
      return { error: 'amountMinor must be a positive integer in centimes' };
    }
    updates.amountMinor = body.amountMinor;
  }

  if (body.currency !== undefined) {
    if (typeof body.currency !== 'string' || !CURRENCY_REGEX.test(body.currency.trim().toUpperCase())) {
      return { error: 'currency must be a 3-letter ISO code (e.g., MAD)' };
    }
    updates.currency = body.currency.trim().toUpperCase();
  }

  if (body.date !== undefined) {
    const parsedDate = parseDateValue(body.date);
    if (!parsedDate) {
      return { error: 'date must be a valid ISO date' };
    }
    updates.date = parsedDate;
  }

  if (body.description !== undefined) {
    if (typeof body.description !== 'string') {
      return { error: 'description must be a string' };
    }
    if (body.description.trim().length > 500) {
      return { error: 'description cannot exceed 500 characters' };
    }
    updates.description = body.description.trim();
  }

  if (!Object.keys(updates).length) {
    return { error: 'At least one updatable field is required' };
  }

  return { data: updates };
};

const buildTransactionFilter = (userId, query = {}) => {
  const filter = { userId: toObjectId(userId) };

  if (query.categoryId !== undefined && query.categoryId !== '') {
    if (!isValidObjectId(query.categoryId)) {
      return { error: 'Invalid categoryId filter format' };
    }
    filter.categoryId = toObjectId(query.categoryId);
  }

  if (query.month !== undefined && query.month !== '') {
    const bounds = parseMonthBounds(query.month);
    if (!bounds) {
      return { error: 'Invalid month filter format; expected YYYY-MM' };
    }
    filter.date = { $gte: bounds.start, $lt: bounds.end };
  } else if (query.startDate || query.endDate) {
    const dateRange = {};
    if (query.startDate) {
      const start = parseDateValue(query.startDate);
      if (!start) {
        return { error: 'Invalid startDate filter format' };
      }
      dateRange.$gte = start;
    }
    if (query.endDate) {
      const end = parseDateValue(query.endDate);
      if (!end) {
        return { error: 'Invalid endDate filter format' };
      }
      // Make YYYY-MM-DD endDate inclusive of the entire UTC day
      if (DATE_ONLY_REGEX.test(String(query.endDate).trim())) {
        const nextDay = new Date(end.getTime() + 24 * 60 * 60 * 1000);
        dateRange.$lt = nextDay;
      } else {
        dateRange.$lte = end;
      }
    }
    if (dateRange.$gte && dateRange.$lt && dateRange.$gte >= dateRange.$lt) {
      return { error: 'startDate must be before or equal to endDate' };
    }
    if (dateRange.$gte && dateRange.$lte && dateRange.$gte > dateRange.$lte) {
      return { error: 'startDate must be before or equal to endDate' };
    }
    filter.date = dateRange;
  }

  return { filter };
};

module.exports = {
  isValidObjectId,
  toObjectId,
  parseMonthBounds,
  parseDateValue,
  verifyCategoryOwnership,
  attachCategoryDetails,
  validateCreateTransaction,
  validateUpdateTransaction,
  buildTransactionFilter,
};

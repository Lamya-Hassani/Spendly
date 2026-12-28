const Transaction = require('../models/Transaction');
const {
  isValidObjectId,
  toObjectId,
  verifyCategoryOwnership,
  attachCategoryDetails,
  validateCreateTransaction,
  validateUpdateTransaction,
  buildTransactionFilter,
} = require('../services/transactionService');

/**
 * Extracts the authenticated user ID set by the JWT auth middleware.
 * Never trusts userId from req.body, req.params, or req.query.
 */
const getAuthenticatedUserId = (req) => {
  const candidate =
    req.user?.userId || req.user?.id || req.user?._id || req.userId || null;
  if (!candidate) {
    return null;
  }
  const asString = String(candidate);
  return isValidObjectId(asString) ? asString : null;
};

const sendError = (res, status, message) =>
  res.status(status).json({
    success: false,
    message,
  });

const sendSuccess = (res, status, message, data) =>
  res.status(status).json({
    success: true,
    message,
    data,
  });

/**
 * GET /api/transactions
 * Optional filters: ?month=YYYY-MM&categoryId=<ObjectId> or ?startDate=...&endDate=...
 */
const listTransactions = async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      return sendError(res, 401, 'Authentication required');
    }

    const { filter, error } = buildTransactionFilter(userId, req.query);
    if (error) {
      return sendError(res, 400, error);
    }

    const transactions = await Transaction.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .lean();

    const enriched = await attachCategoryDetails(transactions, userId);

    return sendSuccess(res, 200, 'Transactions retrieved successfully', enriched);
  } catch (error) {
    console.error('listTransactions error:', error);
    return sendError(res, 500, 'Failed to retrieve transactions');
  }
};

/**
 * POST /api/transactions
 */
const createTransaction = async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      return sendError(res, 401, 'Authentication required');
    }

    const { data, error } = validateCreateTransaction(req.body);
    if (error) {
      return sendError(res, 400, error);
    }

    const ownedCategory = await verifyCategoryOwnership(data.categoryId, userId);
    if (!ownedCategory) {
      return sendError(res, 404, 'Category not found for this user');
    }

    const created = await Transaction.create({
      userId: toObjectId(userId),
      ...data,
    });

    const [enriched] = await attachCategoryDetails([created], userId);

    return sendSuccess(res, 201, 'Transaction created successfully', enriched);
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return sendError(res, 400, error.message);
    }
    console.error('createTransaction error:', error);
    return sendError(res, 500, 'Failed to create transaction');
  }
};

/**
 * GET /api/transactions/:id
 */
const getTransactionById = async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      return sendError(res, 401, 'Authentication required');
    }

    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return sendError(res, 400, 'Invalid transaction ID format');
    }

    const transaction = await Transaction.findOne({
      _id: toObjectId(id),
      userId: toObjectId(userId),
    }).lean();

    if (!transaction) {
      return sendError(res, 404, 'Transaction not found');
    }

    const [enriched] = await attachCategoryDetails([transaction], userId);

    return sendSuccess(res, 200, 'Transaction retrieved successfully', enriched);
  } catch (error) {
    console.error('getTransactionById error:', error);
    return sendError(res, 500, 'Failed to retrieve transaction');
  }
};

/**
 * PUT /api/transactions/:id
 */
const updateTransaction = async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      return sendError(res, 401, 'Authentication required');
    }

    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return sendError(res, 400, 'Invalid transaction ID format');
    }

    const { data, error } = validateUpdateTransaction(req.body);
    if (error) {
      return sendError(res, 400, error);
    }

    if (data.categoryId) {
      const ownedCategory = await verifyCategoryOwnership(data.categoryId, userId);
      if (!ownedCategory) {
        return sendError(res, 404, 'Category not found for this user');
      }
    }

    const updated = await Transaction.findOneAndUpdate(
      { _id: toObjectId(id), userId: toObjectId(userId) },
      { $set: data },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      return sendError(res, 404, 'Transaction not found');
    }

    const [enriched] = await attachCategoryDetails([updated], userId);

    return sendSuccess(res, 200, 'Transaction updated successfully', enriched);
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return sendError(res, 400, error.message);
    }
    console.error('updateTransaction error:', error);
    return sendError(res, 500, 'Failed to update transaction');
  }
};

/**
 * DELETE /api/transactions/:id
 */
const deleteTransaction = async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      return sendError(res, 401, 'Authentication required');
    }

    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return sendError(res, 400, 'Invalid transaction ID format');
    }

    const deleted = await Transaction.findOneAndDelete({
      _id: toObjectId(id),
      userId: toObjectId(userId),
    }).lean();

    if (!deleted) {
      return sendError(res, 404, 'Transaction not found');
    }

    return sendSuccess(res, 200, 'Transaction deleted successfully', deleted);
  } catch (error) {
    console.error('deleteTransaction error:', error);
    return sendError(res, 500, 'Failed to delete transaction');
  }
};

module.exports = {
  listTransactions,
  createTransaction,
  getTransactionById,
  updateTransaction,
  deleteTransaction,
};

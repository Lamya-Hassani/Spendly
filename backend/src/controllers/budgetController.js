const mongoose = require('mongoose');
const Budget = require('../models/Budget');
const Category = require('../models/Category');
const {
  isValidMonth,
  isValidObjectId,
  validateBudget,
} = require('../services/categoryBudgetValidation');

const sendSuccess = (res, status, message, data) =>
  res.status(status).json({ success: true, message, data });

const sendError = (res, status, message) =>
  res.status(status).json({ success: false, message });

const getAuthenticatedUserId = (req) => {
  const candidate =
    req.user?.userId || req.user?.id || req.user?._id || req.userId;
  return isValidObjectId(String(candidate || '')) ? String(candidate) : null;
};

const handleDatabaseError = (res, error, action) => {
  if (error.code === 11000) {
    return sendError(res, 409, 'A budget already exists for this month and scope');
  }
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return sendError(res, 400, error.message);
  }
  console.error(`${action}:`, error);
  return sendError(res, 500, `Failed to ${action}`);
};

const verifyCategoryOwnership = async (categoryId, userId) => {
  if (categoryId === null || categoryId === undefined) {
    return true;
  }
  return Boolean(await Category.exists({ _id: categoryId, userId }));
};

const listBudgets = async (req, res) => {
  const userId = getAuthenticatedUserId(req);
  if (!userId) {
    return sendError(res, 401, 'Authentication required');
  }

  const filter = { userId };
  if (req.query.month !== undefined) {
    if (!isValidMonth(req.query.month)) {
      return sendError(res, 400, 'month must use YYYY-MM format');
    }
    filter.month = req.query.month;
  }

  if (req.query.categoryId !== undefined) {
    if (req.query.categoryId === 'null') {
      filter.categoryId = null;
    } else if (isValidObjectId(req.query.categoryId)) {
      filter.categoryId = req.query.categoryId;
    } else {
      return sendError(
        res,
        400,
        'categoryId must be a valid category ID or null'
      );
    }
  }

  try {
    const budgets = await Budget.find(filter)
      .populate({
        path: 'categoryId',
        select: 'name color icon',
        match: { userId },
      })
      .sort({ month: -1, createdAt: -1 })
      .lean();
    return sendSuccess(res, 200, 'Budgets retrieved successfully', budgets);
  } catch (error) {
    return handleDatabaseError(res, error, 'retrieve budgets');
  }
};

const createBudget = async (req, res) => {
  const userId = getAuthenticatedUserId(req);
  if (!userId) {
    return sendError(res, 401, 'Authentication required');
  }

  const { data, error } = validateBudget(req.body);
  if (error) {
    return sendError(res, 400, error);
  }

  try {
    const ownsCategory = await verifyCategoryOwnership(data.categoryId, userId);
    if (!ownsCategory) {
      return sendError(res, 404, 'Category not found for this user');
    }

    const budget = await Budget.create({ userId, ...data });
    return sendSuccess(res, 201, 'Budget created successfully', budget);
  } catch (createError) {
    return handleDatabaseError(res, createError, 'create budget');
  }
};

const updateBudget = async (req, res) => {
  const userId = getAuthenticatedUserId(req);
  if (!userId) {
    return sendError(res, 401, 'Authentication required');
  }
  if (!isValidObjectId(req.params.id)) {
    return sendError(res, 400, 'Invalid budget ID format');
  }

  const { data, error } = validateBudget(req.body, true);
  if (error) {
    return sendError(res, 400, error);
  }

  try {
    const ownsCategory = await verifyCategoryOwnership(data.categoryId, userId);
    if (!ownsCategory) {
      return sendError(res, 404, 'Category not found for this user');
    }

    const budget = await Budget.findOneAndUpdate(
      { _id: req.params.id, userId },
      { $set: data },
      { new: true, runValidators: true }
    ).lean();
    if (!budget) {
      return sendError(res, 404, 'Budget not found');
    }

    return sendSuccess(res, 200, 'Budget updated successfully', budget);
  } catch (error) {
    return handleDatabaseError(res, error, 'update budget');
  }
};

const deleteBudget = async (req, res) => {
  const userId = getAuthenticatedUserId(req);
  if (!userId) {
    return sendError(res, 401, 'Authentication required');
  }
  if (!isValidObjectId(req.params.id)) {
    return sendError(res, 400, 'Invalid budget ID format');
  }

  try {
    const budget = await Budget.findOneAndDelete({
      _id: req.params.id,
      userId: new mongoose.Types.ObjectId(userId),
    }).lean();
    if (!budget) {
      return sendError(res, 404, 'Budget not found');
    }

    return sendSuccess(res, 200, 'Budget deleted successfully', budget);
  } catch (error) {
    return handleDatabaseError(res, error, 'delete budget');
  }
};

module.exports = {
  createBudget,
  deleteBudget,
  listBudgets,
  updateBudget,
};

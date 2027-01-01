const mongoose = require('mongoose');
const Category = require('../models/Category');
const Budget = require('../models/Budget');
const {
  isValidObjectId,
  validateCategory,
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

const handleDatabaseError = (
  res,
  error,
  action,
  duplicateMessage = 'A record with this value already exists'
) => {
  if (error.code === 11000) {
    return sendError(res, 409, duplicateMessage);
  }
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return sendError(res, 400, error.message);
  }
  console.error(`${action}:`, error);
  return sendError(res, 500, `Failed to ${action}`);
};

const listCategories = async (req, res) => {
  const userId = getAuthenticatedUserId(req);
  if (!userId) {
    return sendError(res, 401, 'Authentication required');
  }

  try {
    const categories = await Category.find({ userId })
      .sort({ name: 1 })
      .collation({ locale: 'en', strength: 2 })
      .lean();
    return sendSuccess(
      res,
      200,
      'Categories retrieved successfully',
      categories
    );
  } catch (error) {
    return handleDatabaseError(res, error, 'retrieve categories');
  }
};

const createCategory = async (req, res) => {
  const userId = getAuthenticatedUserId(req);
  if (!userId) {
    return sendError(res, 401, 'Authentication required');
  }

  const { data, error } = validateCategory(req.body);
  if (error) {
    return sendError(res, 400, error);
  }

  try {
    const category = await Category.create({ userId, ...data });
    return sendSuccess(res, 201, 'Category created successfully', category);
  } catch (createError) {
    return handleDatabaseError(
      res,
      createError,
      'create category',
      'A category with this name already exists'
    );
  }
};

const updateCategory = async (req, res) => {
  const userId = getAuthenticatedUserId(req);
  if (!userId) {
    return sendError(res, 401, 'Authentication required');
  }
  if (!isValidObjectId(req.params.id)) {
    return sendError(res, 400, 'Invalid category ID format');
  }

  const { data, error } = validateCategory(req.body, true);
  if (error) {
    return sendError(res, 400, error);
  }

  try {
    const category = await Category.findOneAndUpdate(
      { _id: req.params.id, userId },
      { $set: data },
      { new: true, runValidators: true }
    ).lean();

    if (!category) {
      return sendError(res, 404, 'Category not found');
    }
    return sendSuccess(res, 200, 'Category updated successfully', category);
  } catch (updateError) {
    return handleDatabaseError(
      res,
      updateError,
      'update category',
      'A category with this name already exists'
    );
  }
};

const deleteCategory = async (req, res) => {
  const userId = getAuthenticatedUserId(req);
  if (!userId) {
    return sendError(res, 401, 'Authentication required');
  }
  if (!isValidObjectId(req.params.id)) {
    return sendError(res, 400, 'Invalid category ID format');
  }

  try {
    const categoryId = new mongoose.Types.ObjectId(req.params.id);
    const ownerId = new mongoose.Types.ObjectId(userId);
    const transaction = await mongoose.connection
      .collection('transactions')
      .findOne(
        { userId: ownerId, categoryId },
        { projection: { _id: 1 } }
      );

    if (transaction) {
      return sendError(
        res,
        409,
        'Category is used by transactions; reassign or delete them first'
      );
    }

    const categoryBudget = await Budget.exists({
      userId: ownerId,
      categoryId,
    });
    if (categoryBudget) {
      return sendError(
        res,
        409,
        'Delete this category budget before deleting the category'
      );
    }

    const category = await Category.findOneAndDelete({
      _id: categoryId,
      userId: ownerId,
    }).lean();
    if (!category) {
      return sendError(res, 404, 'Category not found');
    }

    return sendSuccess(res, 200, 'Category deleted successfully', category);
  } catch (error) {
    return handleDatabaseError(res, error, 'delete category');
  }
};

module.exports = {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
};

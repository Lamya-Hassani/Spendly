const mongoose = require('mongoose');
const { sendSuccess, sendError } = require('../utils/response');
const {
  parseMonth,
  getMonthlyStatistics,
  getCategoryStatistics,
} = require('../services/statisticsService');

/** Both endpoints share the same checks; only the statistics function changes. */
const handleStatistics = (getStatistics, message) => async (req, res, next) => {
  try {
    // Set by the JWT middleware. Never read userId from the query or the body.
    const userId = req.user?.userId;
    if (!mongoose.isValidObjectId(userId)) {
      return sendError(res, 401, 'Authentication required');
    }

    const month = parseMonth(req.query.month);
    if (!month) {
      return sendError(res, 400, 'Invalid month format; expected YYYY-MM');
    }

    return sendSuccess(res, 200, message, await getStatistics(userId, month));
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  monthly: handleStatistics(getMonthlyStatistics, 'Monthly statistics retrieved successfully'),
  categories: handleStatistics(getCategoryStatistics, 'Category statistics retrieved successfully'),
};

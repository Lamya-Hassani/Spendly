const mongoose = require('mongoose');

const budgetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'userId is required'],
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
    },
    month: {
      type: String,
      required: [true, 'month is required'],
      match: [/^\d{4}-(0[1-9]|1[0-2])$/, 'month must use YYYY-MM format'],
      validate: {
        validator: (month) => Number(month.slice(0, 4)) > 0,
        message: 'month must have a year greater than zero',
      },
    },
    limitMinor: {
      type: Number,
      required: [true, 'limitMinor is required'],
      min: [1, 'limitMinor must be greater than zero'],
      validate: {
        validator: Number.isInteger,
        message: 'limitMinor must be an integer in centimes',
      },
    },
    currency: {
      type: String,
      default: 'MAD',
      uppercase: true,
      trim: true,
      match: [/^[A-Z]{3}$/, 'currency must be a 3-letter ISO code'],
    },
  },
  {
    collection: 'budgets',
    timestamps: { createdAt: true, updatedAt: false },
  }
);

budgetSchema.index(
  { userId: 1, month: 1, categoryId: 1 },
  { unique: true }
);

module.exports =
  mongoose.models.Budget || mongoose.model('Budget', budgetSchema);

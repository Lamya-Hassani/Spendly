const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'userId is required'],
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'categoryId is required'],
    },
    title: {
      type: String,
      required: [true, 'title is required'],
      trim: true,
      minlength: [1, 'title cannot be empty'],
      maxlength: [120, 'title cannot exceed 120 characters'],
    },
    amountMinor: {
      type: Number,
      required: [true, 'amountMinor is required'],
      min: [1, 'amountMinor must be greater than zero'],
      validate: {
        validator: Number.isInteger,
        message: 'amountMinor must be an integer in centimes',
      },
    },
    currency: {
      type: String,
      required: [true, 'currency is required'],
      default: 'MAD',
      uppercase: true,
      trim: true,
      match: [/^[A-Z]{3}$/, 'currency must be a 3-letter ISO code'],
    },
    date: {
      type: Date,
      required: [true, 'date is required'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [500, 'description cannot exceed 500 characters'],
    },
  },
  {
    collection: 'transactions',
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Indexes defined in the Spendly specification (Section 3.11)
transactionSchema.index({ userId: 1 });
transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index({ userId: 1, categoryId: 1 });

module.exports =
  mongoose.models.Transaction || mongoose.model('Transaction', transactionSchema);

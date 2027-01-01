const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'userId is required'],
    },
    name: {
      type: String,
      required: [true, 'name is required'],
      trim: true,
      minlength: [1, 'name cannot be empty'],
      maxlength: [50, 'name cannot exceed 50 characters'],
    },
    color: {
      type: String,
      default: '#1B6F8A',
      match: [/^#[0-9A-Fa-f]{6}$/, 'color must be a 6-digit hex color'],
    },
    icon: {
      type: String,
      default: 'tag',
      trim: true,
      maxlength: [50, 'icon cannot exceed 50 characters'],
    },
  },
  {
    collection: 'categories',
    timestamps: { createdAt: true, updatedAt: false },
  }
);

categorySchema.index(
  { userId: 1, name: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } }
);

module.exports =
  mongoose.models.Category || mongoose.model('Category', categorySchema);

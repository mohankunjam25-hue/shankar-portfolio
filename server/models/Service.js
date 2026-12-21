const mongoose = require('mongoose');
const { SERVICE_ICONS } = require('../utils/constants');

const serviceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Service title is required'],
      trim: true,
      unique: true,
      minlength: [2, 'Title must be at least 2 characters'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Service description is required'],
      trim: true,
      maxlength: [600, 'Description cannot exceed 600 characters'],
    },
    icon: {
      type: String,
      enum: SERVICE_ICONS,
      default: 'Film',
    },
    videoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    videoPublicId: {
      type: String,
      trim: true,
      default: '',
    },
    active: {
      type: Boolean,
      default: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

serviceSchema.index({ active: 1, sortOrder: 1, createdAt: 1 });

serviceSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Service', serviceSchema);

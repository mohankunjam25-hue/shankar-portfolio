const mongoose = require('mongoose');
const { INQUIRY_STATUSES, BRIEF_REVIEW_STATUSES } = require('../utils/constants');

const inquirySchema = new mongoose.Schema(
  {
    inquiryKind: {
      type: String,
      enum: ['general', 'project_brief'],
      default: 'project_brief',
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    clientName: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [30, 'Phone number cannot exceed 30 characters'],
      default: '',
    },
    brandLink: {
      type: String,
      trim: true,
      maxlength: [300, 'Brand/social link is too long'],
      default: '',
    },
    projectType: {
      type: String,
      required: [true, 'Project type is required'],
      trim: true,
      maxlength: [100, 'Project type cannot exceed 100 characters'],
    },
    platforms: {
      type: [String],
      default: [],
    },
    duration: {
      type: String,
      trim: true,
      maxlength: [60],
      default: '',
    },
    videoCount: {
      type: String,
      trim: true,
      maxlength: [60],
      default: '',
    },
    footageStatus: {
      type: String,
      trim: true,
      maxlength: [80],
      default: '',
    },
    footageUrl: {
      type: String,
      trim: true,
      maxlength: [500],
      default: '',
    },
    extras: {
      type: [String],
      default: [],
    },
    referenceUrl: {
      type: String,
      trim: true,
      maxlength: [500],
      default: '',
    },
    deadline: {
      type: String,
      trim: true,
      maxlength: [80],
      default: '',
    },
    budget: {
      type: String,
      trim: true,
      maxlength: [80],
      default: '',
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      trim: true,
      minlength: [10, 'Message must be at least 10 characters'],
      maxlength: [2500, 'Message cannot exceed 2500 characters'],
    },
    status: {
      type: String,
      enum: INQUIRY_STATUSES,
      default: 'new',
    },
    // Admin brief review workflow (distinct from client's original submission)
    briefReviewStatus: {
      type: String,
      enum: BRIEF_REVIEW_STATUSES,
      default: 'received',
    },
    consistencyFlags: {
      type: [String],
      default: [],
    },
    adminReviewNotes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Admin review notes cannot exceed 2000 characters'],
      default: '',
    },
    briefSharedAt: {
      type: Date,
      default: null,
    },
    briefUpdatedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

inquirySchema.index({ status: 1, createdAt: -1 });
inquirySchema.index({ inquiryKind: 1, createdAt: -1 });
inquirySchema.index({ userId: 1, createdAt: -1 });
inquirySchema.index({ createdAt: -1 });

inquirySchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Inquiry', inquirySchema);

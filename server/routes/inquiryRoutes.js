const express = require('express');
const {
  checkQuickConnectEmail,
  sendQuickConnectOtp,
  verifyQuickConnectOtp,
  verifyQuickConnectLink,
  createInquiry,
  getMyInquiries,
  getMyInquiryPdf,
  getAdminInquiryPdf,
  getInquiries,
  updateInquiryStatus,
  updateInquiryReview,
  shareReviewedBrief,
  deleteInquiry,
} = require('../controllers/inquiryController');
const AppError = require('../utils/AppError');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { requireClientAuth, optionalClientAuth } = require('../middleware/clientAuth');
const { validateBody } = require('../middleware/validate');
const { inquiryLimiter, emailCheckLimiter } = require('../middleware/rateLimiters');
const {
  inquiryCreateSchema,
  inquiryStatusSchema,
  inquiryReviewUpdateSchema,
} = require('../utils/validators');

const requireClientForProjectBrief = (req, _res, next) => {
  const isBrief = (req.body?.inquiryKind || 'project_brief') === 'project_brief';
  if (isBrief && !req.clientUser) {
    return next(
      new AppError('Please sign in with Google to submit a video editing project brief.', 401)
    );
  }
  return next();
};

const router = express.Router();

// Client-authenticated routes for viewing own submitted project briefs & PDF docs
router.get('/mine', requireClientAuth, getMyInquiries);
router.get('/mine/:id/pdf', requireClientAuth, getMyInquiryPdf);

// Live email verification, OTP ownership proof & duplicate check for Quick Connect
router.post('/check-email', emailCheckLimiter, checkQuickConnectEmail);
router.post('/send-otp', emailCheckLimiter, sendQuickConnectOtp);
router.post('/verify-otp', emailCheckLimiter, verifyQuickConnectOtp);
router.post('/verify-link', emailCheckLimiter, verifyQuickConnectLink);

// Public Quick Connect OR Google-authenticated Video Editing Brief
router.post(
  '/',
  inquiryLimiter,
  optionalClientAuth,
  requireClientForProjectBrief,
  validateBody(inquiryCreateSchema),
  createInquiry
);

// Admin-only routes
router.get('/', requireAuth, requireAdmin, getInquiries);
router.get('/:id/pdf', requireAuth, requireAdmin, getAdminInquiryPdf);
router.patch('/:id', requireAuth, requireAdmin, validateBody(inquiryStatusSchema), updateInquiryStatus);
router.patch(
  '/:id/review',
  requireAuth,
  requireAdmin,
  validateBody(inquiryReviewUpdateSchema),
  updateInquiryReview
);
router.post('/:id/share-brief', requireAuth, requireAdmin, shareReviewedBrief);
router.delete('/:id', requireAuth, requireAdmin, deleteInquiry);

module.exports = router;

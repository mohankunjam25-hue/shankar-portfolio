const express = require('express');
const { getUploadSignature, getUploadStatus } = require('../controllers/uploadController');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { uploadLimiter } = require('../middleware/rateLimiters');
const { uploadSignatureSchema } = require('../utils/validators');

const router = express.Router();

router.get('/status', requireAuth, requireAdmin, getUploadStatus);
router.post(
  '/signature',
  requireAuth,
  requireAdmin,
  uploadLimiter,
  validateBody(uploadSignatureSchema),
  getUploadSignature
);

module.exports = router;

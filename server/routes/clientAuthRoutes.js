const express = require('express');
const {
  getGoogleAuthConfig,
  loginWithGoogle,
  getClientMe,
  logoutClient,
} = require('../controllers/clientAuthController');
const { requireClientAuth } = require('../middleware/clientAuth');
const { authLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

router.get('/config', getGoogleAuthConfig);
router.post('/google', authLimiter, loginWithGoogle);
router.get('/me', requireClientAuth, getClientMe);
router.post('/logout', logoutClient);

module.exports = router;

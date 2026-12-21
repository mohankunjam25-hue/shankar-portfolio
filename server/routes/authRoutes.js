const express = require('express');
const { login, logout, getMe } = require('../controllers/authController');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimiters');
const { loginSchema } = require('../utils/validators');

const router = express.Router();

router.post('/login', authLimiter, validateBody(loginSchema), login);
router.post('/logout', logout);
router.get('/me', requireAuth, requireAdmin, getMe);

module.exports = router;

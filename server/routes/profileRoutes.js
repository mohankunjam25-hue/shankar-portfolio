const express = require('express');
const { getProfile, updateProfile } = require('../controllers/profileController');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { profileUpdateSchema } = require('../utils/validators');

const router = express.Router();

router.get('/', getProfile);
router.put('/', requireAuth, requireAdmin, validateBody(profileUpdateSchema), updateProfile);

module.exports = router;

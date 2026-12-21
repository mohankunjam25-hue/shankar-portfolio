const express = require('express');
const { getDashboardOverview } = require('../controllers/dashboardController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/overview', requireAuth, requireAdmin, getDashboardOverview);

module.exports = router;

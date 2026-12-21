const express = require('express');
const {
  getServices,
  createService,
  updateService,
  deleteService,
} = require('../controllers/serviceController');
const { optionalAuth, requireAuth, requireAdmin } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { serviceCreateSchema, serviceUpdateSchema } = require('../utils/validators');

const router = express.Router();

router.get('/', optionalAuth, getServices);
router.post('/', requireAuth, requireAdmin, validateBody(serviceCreateSchema), createService);
router.put('/:id', requireAuth, requireAdmin, validateBody(serviceUpdateSchema), updateService);
router.delete('/:id', requireAuth, requireAdmin, deleteService);

module.exports = router;

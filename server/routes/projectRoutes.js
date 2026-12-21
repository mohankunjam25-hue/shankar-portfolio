const express = require('express');
const {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
} = require('../controllers/projectController');
const { optionalAuth, requireAuth, requireAdmin } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { projectCreateSchema, projectUpdateSchema } = require('../utils/validators');

const router = express.Router();

router.get('/', optionalAuth, getProjects);
router.get('/:id', optionalAuth, getProjectById);
router.post('/', requireAuth, requireAdmin, validateBody(projectCreateSchema), createProject);
router.put('/:id', requireAuth, requireAdmin, validateBody(projectUpdateSchema), updateProject);
router.delete('/:id', requireAuth, requireAdmin, deleteProject);

module.exports = router;

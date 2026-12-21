const Project = require('../models/Project');
const AppError = require('../utils/AppError');
const { PROJECT_CATEGORIES } = require('../utils/constants');
const { deleteAssetByPublicId, getOptimizedMediaUrl } = require('../services/cloudinaryService');
const { sendSuccess } = require('../utils/response');

const decorateProject = (project) => {
  const obj = typeof project.toJSON === 'function' ? project.toJSON() : { ...project };
  obj.optimizedVideoUrl = getOptimizedMediaUrl(obj.videoUrl, 'video');
  obj.optimizedThumbnailUrl = getOptimizedMediaUrl(obj.thumbnailUrl, 'image');
  return obj;
};

const getProjects = async (req, res, next) => {
  try {
    const isAdmin = Boolean(req.admin && req.admin.role === 'admin');
    const includeAll = isAdmin && req.query.includeAll === 'true';

    const filter = {};
    if (!includeAll) {
      filter.published = true;
    }

    if (req.query.category && req.query.category !== 'All') {
      if (PROJECT_CATEGORIES.includes(req.query.category)) {
        filter.category = req.query.category;
      } else {
        return next(new AppError('Invalid project category filter.', 400));
      }
    }

    if (req.query.featured === 'true') {
      filter.featured = true;
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 24));
    const skip = (page - 1) * limit;

    const [projects, total] = await Promise.all([
      Project.find(filter)
        .sort({ featured: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Project.countDocuments(filter),
    ]);

    return sendSuccess(
      res,
      projects.map(decorateProject),
      'Projects retrieved successfully.',
      200,
      {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      }
    );
  } catch (err) {
    next(err);
  }
};

const getProjectById = async (req, res, next) => {
  try {
    const isAdmin = Boolean(req.admin && req.admin.role === 'admin');
    const project = await Project.findById(req.params.id);

    if (!project || (!project.published && !isAdmin)) {
      return next(new AppError('Project not found.', 404));
    }

    return sendSuccess(res, decorateProject(project), 'Project retrieved successfully.');
  } catch (err) {
    next(err);
  }
};

const createProject = async (req, res, next) => {
  try {
    const project = await Project.create(req.validatedBody);
    return sendSuccess(res, decorateProject(project), 'Project created successfully.', 201);
  } catch (err) {
    next(err);
  }
};

const updateProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return next(new AppError('Project not found.', 404));
    }

    const updates = req.validatedBody;
    const oldVideoPublicId = project.videoPublicId;
    const oldThumbnailPublicId = project.thumbnailPublicId;

    Object.assign(project, updates);
    await project.save();

    if (
      updates.videoPublicId !== undefined &&
      oldVideoPublicId &&
      oldVideoPublicId !== project.videoPublicId
    ) {
      await deleteAssetByPublicId(oldVideoPublicId, 'video');
    }

    if (
      updates.thumbnailPublicId !== undefined &&
      oldThumbnailPublicId &&
      oldThumbnailPublicId !== project.thumbnailPublicId
    ) {
      await deleteAssetByPublicId(oldThumbnailPublicId, 'image');
    }

    return sendSuccess(res, decorateProject(project), 'Project updated successfully.');
  } catch (err) {
    next(err);
  }
};

const deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);
    if (!project) {
      return next(new AppError('Project not found.', 404));
    }

    const cleanup = await Promise.all([
      deleteAssetByPublicId(project.videoPublicId, 'video'),
      deleteAssetByPublicId(project.thumbnailPublicId, 'image'),
    ]);

    return sendSuccess(
      res,
      { id: project._id, mediaCleanup: { video: cleanup[0], thumbnail: cleanup[1] } },
      'Project deleted successfully.'
    );
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
};

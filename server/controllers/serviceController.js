const Service = require('../models/Service');
const AppError = require('../utils/AppError');
const { deleteAssetByPublicId } = require('../services/cloudinaryService');
const { sendSuccess } = require('../utils/response');

const getServices = async (req, res, next) => {
  try {
    const isAdmin = Boolean(req.admin && req.admin.role === 'admin');
    const includeAll = isAdmin && req.query.includeAll === 'true';

    const filter = includeAll ? {} : { active: true };
    const services = await Service.find(filter).sort({ sortOrder: 1, createdAt: 1 });

    return sendSuccess(res, services, 'Services retrieved successfully.');
  } catch (err) {
    next(err);
  }
};

const createService = async (req, res, next) => {
  try {
    const service = await Service.create(req.validatedBody);
    return sendSuccess(res, service, 'Service created successfully.', 201);
  } catch (err) {
    next(err);
  }
};

const updateService = async (req, res, next) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) {
      return next(new AppError('Service not found.', 404));
    }

    const oldVideoPublicId = service.videoPublicId;
    Object.assign(service, req.validatedBody);
    await service.save();

    if (
      req.validatedBody.videoPublicId !== undefined &&
      oldVideoPublicId &&
      oldVideoPublicId !== service.videoPublicId
    ) {
      await deleteAssetByPublicId(oldVideoPublicId, 'video');
    }

    return sendSuccess(res, service, 'Service updated successfully.');
  } catch (err) {
    next(err);
  }
};

const deleteService = async (req, res, next) => {
  try {
    const service = await Service.findByIdAndDelete(req.params.id);
    if (!service) {
      return next(new AppError('Service not found.', 404));
    }

    if (service.videoPublicId) {
      await deleteAssetByPublicId(service.videoPublicId, 'video');
    }

    return sendSuccess(res, { id: service._id }, 'Service deleted successfully.');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getServices,
  createService,
  updateService,
  deleteService,
};

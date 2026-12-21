const { generateSignedUploadParams } = require('../services/cloudinaryService');
const { isCloudinaryConfigured } = require('../config/cloudinary');
const { sendSuccess } = require('../utils/response');

const getUploadSignature = async (req, res, next) => {
  try {
    const params = generateSignedUploadParams(req.validatedBody);
    return sendSuccess(res, params, 'Upload signature generated successfully.');
  } catch (err) {
    next(err);
  }
};

const getUploadStatus = async (_req, res) => {
  return sendSuccess(
    res,
    { configured: isCloudinaryConfigured() },
    'Upload service status retrieved.'
  );
};

module.exports = {
  getUploadSignature,
  getUploadStatus,
};

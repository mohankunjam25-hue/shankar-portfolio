const {
  cloudinary,
  isCloudinaryConfigured,
  configureCloudinary,
} = require('../config/cloudinary');
const { ALLOWED_UPLOAD_FOLDERS } = require('../utils/constants');
const { isOwnedCloudinaryPublicId } = require('../utils/sanitize');
const AppError = require('../utils/AppError');

const ensureConfigured = () => {
  if (!isCloudinaryConfigured() || !configureCloudinary()) {
    throw new AppError(
      'Cloudinary is not configured yet. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET on the server.',
      503
    );
  }
};

/**
 * Generates signed parameters for direct browser-to-Cloudinary uploads.
 * Only authenticated admins can call this endpoint.
 */
const generateSignedUploadParams = ({ uploadType, fileFormat, fileSize }) => {
  const config = ALLOWED_UPLOAD_FOLDERS[uploadType];
  if (!config) {
    throw new AppError('Unsupported upload type.', 400);
  }

  if (fileFormat && !config.allowedFormats.includes(fileFormat.toLowerCase())) {
    throw new AppError(
      `Unsupported file format ".${fileFormat}". Allowed formats: ${config.allowedFormats.join(', ')}`,
      400
    );
  }

  if (fileSize && fileSize > config.maxFileSizeBytes) {
    const maxMb = Math.round(config.maxFileSizeBytes / (1024 * 1024));
    throw new AppError(`File exceeds the maximum allowed size of ${maxMb} MB.`, 400);
  }

  ensureConfigured();

  const timestamp = Math.round(Date.now() / 1000);
  const paramsToSign = {
    timestamp,
    folder: config.folder,
    allowed_formats: config.allowedFormats.join(','),
  };

  if (config.resourceType === 'image') {
    paramsToSign.transformation = uploadType === 'profile' ? 'q_auto,f_auto,c_limit,w_900' : 'q_auto,f_auto,c_limit,w_1280';
  }

  const signature = cloudinary.utils.api_sign_request(
    paramsToSign,
    process.env.CLOUDINARY_API_SECRET
  );

  return {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    timestamp,
    signature,
    folder: config.folder,
    resourceType: config.resourceType,
    allowedFormats: config.allowedFormats,
    maxFileSizeBytes: config.maxFileSizeBytes,
    transformation: paramsToSign.transformation || undefined,
    uploadUrl: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/${config.resourceType}/upload`,
  };
};

/**
 * Deletes an asset from Cloudinary if configured and if it belongs to this portfolio.
 */
const deleteAssetByPublicId = async (publicId, resourceType = 'image') => {
  if (!publicId || !isOwnedCloudinaryPublicId(publicId)) {
    return { skipped: true, reason: 'No owned publicId provided' };
  }

  if (!isCloudinaryConfigured()) {
    return { skipped: true, reason: 'Cloudinary not configured' };
  }

  configureCloudinary();

  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
      invalidate: true,
    });
    return { deleted: result?.result === 'ok', result };
  } catch (err) {
    if (process.env.NODE_ENV !== 'test') {
      console.error(`[Cloudinary Delete Warning] ${publicId}:`, err.message);
    }
    return { deleted: false, error: err.message };
  }
};

/**
 * Builds an optimized Cloudinary delivery URL for videos or images when given a Cloudinary URL.
 * Non-Cloudinary URLs are returned untouched.
 */
const getOptimizedMediaUrl = (url, resourceType = 'image') => {
  if (!url || typeof url !== 'string' || !url.includes('res.cloudinary.com')) {
    return url;
  }
  const transform = resourceType === 'video' ? 'f_auto,q_auto' : 'f_auto,q_auto';
  const marker = '/upload/';
  const idx = url.indexOf(marker);
  if (idx === -1) return url;
  const after = url.slice(idx + marker.length);
  if (after.startsWith('f_auto') || after.startsWith('q_auto')) {
    return url;
  }
  return `${url.slice(0, idx + marker.length)}${transform}/${after}`;
};

module.exports = {
  generateSignedUploadParams,
  deleteAssetByPublicId,
  getOptimizedMediaUrl,
};

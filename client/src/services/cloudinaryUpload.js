import axios from 'axios';
import apiClient from './apiClient';

const ALLOWED_CLIENT_TYPES = {
  profile: {
    accept: 'image/jpeg,image/png,image/webp',
    formats: ['jpg', 'jpeg', 'png', 'webp'],
    maxBytes: 5 * 1024 * 1024,
    label: 'JPG, PNG, or WebP (max 5 MB)',
  },
  thumbnail: {
    accept: 'image/jpeg,image/png,image/webp',
    formats: ['jpg', 'jpeg', 'png', 'webp'],
    maxBytes: 8 * 1024 * 1024,
    label: 'JPG, PNG, or WebP (max 8 MB)',
  },
  video: {
    accept: 'video/mp4,video/quicktime,video/webm,video/x-m4v',
    formats: ['mp4', 'mov', 'webm', 'm4v'],
    maxBytes: 150 * 1024 * 1024,
    label: 'MP4, MOV, WebM, or M4V (max 150 MB)',
  },
};

export const getUploadConstraints = (uploadType) => ALLOWED_CLIENT_TYPES[uploadType];

export const getFileExtension = (filename = '') => {
  const parts = filename.split('.');
  return parts.length > 1 ? parts.pop().toLowerCase() : '';
};

/**
 * Performs a secure signed direct upload from the browser to Cloudinary.
 * API secret never leaves the backend.
 */
export const uploadToCloudinary = async ({ file, uploadType, onProgress }) => {
  const constraints = ALLOWED_CLIENT_TYPES[uploadType];
  if (!constraints) {
    throw new Error('Invalid upload type.');
  }

  const ext = getFileExtension(file.name);
  if (!constraints.formats.includes(ext)) {
    throw new Error(`Unsupported file format. Please upload ${constraints.label}.`);
  }

  if (file.size > constraints.maxBytes) {
    throw new Error(`File is too large. Please upload ${constraints.label}.`);
  }

  // 1. Request signed parameters from authenticated backend endpoint
  const sigResponse = await apiClient.post('/upload/signature', {
    uploadType,
    fileFormat: ext,
    fileSize: file.size,
  });

  const params = sigResponse.data?.data;
  if (!params?.signature || !params?.uploadUrl) {
    throw new Error('Could not obtain upload signature from server.');
  }

  // 2. Upload directly to Cloudinary using FormData
  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', params.apiKey);
  formData.append('timestamp', String(params.timestamp));
  formData.append('signature', params.signature);
  formData.append('folder', params.folder);
  formData.append('allowed_formats', params.allowedFormats.join(','));
  if (params.transformation) {
    formData.append('transformation', params.transformation);
  }

  const uploadRes = await axios.post(params.uploadUrl, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: uploadType === 'video' ? 10 * 60 * 1000 : 60 * 1000,
    onUploadProgress: (progressEvent) => {
      if (onProgress && progressEvent.total) {
        const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(pct);
      }
    },
  });

  return {
    secureUrl: uploadRes.data.secure_url,
    publicId: uploadRes.data.public_id,
    duration: uploadRes.data.duration,
    width: uploadRes.data.width,
    height: uploadRes.data.height,
  };
};

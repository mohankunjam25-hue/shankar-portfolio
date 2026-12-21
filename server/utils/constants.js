const PROJECT_CATEGORIES = [
  'Instagram Reels',
  'YouTube Shorts',
  'YouTube Videos',
  'Promotional Videos',
  'Business Videos',
  'Cinematic Videos',
];

const INQUIRY_STATUSES = ['new', 'contacted', 'completed'];

const BRIEF_REVIEW_STATUSES = [
  'received',
  'under_review',
  'clarification_required',
  'ready_to_share',
  'shared',
];

const SERVICE_ICONS = [
  'Smartphone',
  'Zap',
  'Youtube',
  'Megaphone',
  'Briefcase',
  'Film',
  'Clapperboard',
  'Sparkles',
  'Scissors',
  'Video',
  'Layers',
  'Tv',
];

const ALLOWED_UPLOAD_FOLDERS = {
  profile: {
    folder: 'shankar-portfolio/profile',
    resourceType: 'image',
    allowedFormats: ['jpg', 'jpeg', 'png', 'webp'],
    maxFileSizeBytes: 5 * 1024 * 1024, // 5 MB
  },
  thumbnail: {
    folder: 'shankar-portfolio/thumbnails',
    resourceType: 'image',
    allowedFormats: ['jpg', 'jpeg', 'png', 'webp'],
    maxFileSizeBytes: 8 * 1024 * 1024, // 8 MB
  },
  video: {
    folder: 'shankar-portfolio/videos',
    resourceType: 'video',
    allowedFormats: ['mp4', 'mov', 'webm', 'm4v'],
    maxFileSizeBytes: 150 * 1024 * 1024, // 150 MB
  },
};

module.exports = {
  PROJECT_CATEGORIES,
  INQUIRY_STATUSES,
  BRIEF_REVIEW_STATUSES,
  SERVICE_ICONS,
  ALLOWED_UPLOAD_FOLDERS,
};

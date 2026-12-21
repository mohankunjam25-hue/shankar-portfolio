/**
 * Express 5-compatible recursive sanitizer that removes MongoDB operator keys
 * (starting with '$' or containing '.') and null bytes from plain objects.
 */
const sanitizeValue = (value) => {
  if (typeof value === 'string') {
    return value.replace(/\0/g, '').trim();
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      clean[key] = sanitizeValue(val);
    }
    return clean;
  }
  return value;
};

/**
 * Normalizes a phone/WhatsApp number to digits only for wa.me links.
 */
const normalizeWhatsAppNumber = (num) => {
  if (!num || typeof num !== 'string') return '';
  return num.replace(/[^\d]/g, '');
};

/**
 * Checks whether a URL uses https:// (or relative / path) and is not javascript: etc.
 */
const isSafeUrl = (value) => {
  if (!value) return true;
  if (typeof value !== 'string') return false;
  if (value.startsWith('/')) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

/**
 * Validates that a Cloudinary publicId belongs to the expected portfolio prefix
 * before attempting asset deletion, preventing arbitrary asset deletion.
 */
const isOwnedCloudinaryPublicId = (publicId) => {
  if (!publicId || typeof publicId !== 'string') return false;
  return publicId.startsWith('shankar-portfolio/');
};

module.exports = {
  sanitizeValue,
  normalizeWhatsAppNumber,
  isSafeUrl,
  isOwnedCloudinaryPublicId,
};

export const buildWhatsAppUrl = (
  number,
  message = "Hi Shankar, I'd like to discuss a video editing project."
) => {
  if (!number || typeof number !== 'string') return '';
  const digits = number.replace(/[^\d]/g, '');
  if (!digits) return '';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
};

export const formatDate = (isoString) => {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const getCloudinaryOptimizedThumb = (url) => {
  if (!url || typeof url !== 'string') return '';
  if (!url.includes('res.cloudinary.com')) return url;
  const marker = '/upload/';
  const idx = url.indexOf(marker);
  if (idx === -1) return url;
  const after = url.slice(idx + marker.length);
  if (after.startsWith('f_auto') || after.startsWith('q_auto')) return url;
  return `${url.slice(0, idx + marker.length)}f_auto,q_auto,w_900,c_limit/${after}`;
};

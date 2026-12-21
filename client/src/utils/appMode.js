const rawMode = String(import.meta.env.VITE_APP_MODE || 'both').trim().toLowerCase();

export const APP_MODE =
  rawMode === 'public' || rawMode === 'admin' ? rawMode : 'both';

export const IS_PUBLIC_ONLY = APP_MODE === 'public';
export const IS_ADMIN_ONLY = APP_MODE === 'admin';
export const ADMIN_ENABLED = APP_MODE !== 'public';

export const ADMIN_BASE_PATH = IS_ADMIN_ONLY ? '' : '/admin';

/**
 * Returns the route path for an admin view in either standalone admin mode
 * (`/`, `/login`, `/projects`) or combined local dev mode (`/admin`, `/admin/login`, `/admin/projects`).
 */
export const adminPath = (subPath = '') => {
  const cleaned = String(subPath || '').replace(/^\/+|\/+$/g, '');
  if (!cleaned) {
    return IS_ADMIN_ONLY ? '/' : '/admin';
  }
  return IS_ADMIN_ONLY ? `/${cleaned}` : `/admin/${cleaned}`;
};

export const PUBLIC_SITE_URL = (
  import.meta.env.VITE_PUBLIC_SITE_URL || ''
)
  .trim()
  .replace(/\/$/, '');

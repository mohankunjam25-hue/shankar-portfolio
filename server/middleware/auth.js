const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const AppError = require('../utils/AppError');

const COOKIE_NAME = 'sk_admin_token';

const extractToken = (req) => {
  if (req.cookies && req.cookies[COOKIE_NAME]) {
    return req.cookies[COOKIE_NAME];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
};

const signAdminToken = (admin) => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('JWT_SECRET must be configured with at least 16 characters');
  }
  return jwt.sign(
    {
      sub: admin._id.toString(),
      role: admin.role,
    },
    secret,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    }
  );
};

const getCookieOptions = () => {
  const isProd = process.env.NODE_ENV === 'production';
  const secure = process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : isProd;
  const sameSite = process.env.COOKIE_SAME_SITE || (isProd ? 'none' : 'lax');

  return {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
};

const isAdminAuthDisabled = () => process.env.ALLOW_ADMIN_AUTH === 'false';

const requireAuth = async (req, _res, next) => {
  if (isAdminAuthDisabled()) {
    return next(new AppError('Route not found.', 404));
  }
  try {
    const token = extractToken(req);
    if (!token) {
      return next(new AppError('Authentication required. Please log in.', 401));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const admin = await Admin.findById(decoded.sub);
    if (!admin) {
      return next(new AppError('Account no longer exists. Please log in again.', 401));
    }

    req.admin = admin;
    next();
  } catch (err) {
    next(err);
  }
};

const requireAdmin = (req, _res, next) => {
  if (!req.admin || req.admin.role !== 'admin') {
    return next(new AppError('Forbidden: admin access required.', 403));
  }
  next();
};

const optionalAuth = async (req, _res, next) => {
  if (isAdminAuthDisabled()) {
    return next();
  }
  try {
    const token = extractToken(req);
    if (!token) return next();
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const admin = await Admin.findById(decoded.sub);
    if (admin) {
      req.admin = admin;
    }
  } catch {
    // Ignore invalid/expired tokens for optional public endpoints
  }
  next();
};

module.exports = {
  COOKIE_NAME,
  signAdminToken,
  getCookieOptions,
  requireAuth,
  requireAdmin,
  optionalAuth,
};

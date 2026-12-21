const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { getCookieOptions } = require('./auth');

const CLIENT_COOKIE_NAME = 'sk_client_token';

const extractClientToken = (req) => {
  if (req.cookies && req.cookies[CLIENT_COOKIE_NAME]) {
    return req.cookies[CLIENT_COOKIE_NAME];
  }
  return null;
};

const signClientToken = (user) => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('JWT_SECRET must be configured with at least 16 characters');
  }
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: 'client',
    },
    secret,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '14d',
    }
  );
};

const getClientCookieOptions = () => ({
  ...getCookieOptions(),
  maxAge: 14 * 24 * 60 * 60 * 1000,
});

const requireClientAuth = async (req, _res, next) => {
  try {
    const token = extractClientToken(req);
    if (!token) {
      return next(new AppError('Please sign in with Google to continue.', 401));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'client') {
      return next(new AppError('Invalid client session. Please sign in with Google.', 401));
    }

    const user = await User.findById(decoded.sub);
    if (!user) {
      return next(new AppError('Account not found. Please sign in with Google again.', 401));
    }

    req.clientUser = user;
    next();
  } catch (err) {
    next(err);
  }
};

const optionalClientAuth = async (req, _res, next) => {
  try {
    const token = extractClientToken(req);
    if (!token) return next();
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'client') return next();
    const user = await User.findById(decoded.sub);
    if (user) {
      req.clientUser = user;
    }
  } catch {
    // Ignore expired/invalid tokens on optional check
  }
  next();
};

module.exports = {
  CLIENT_COOKIE_NAME,
  signClientToken,
  getClientCookieOptions,
  requireClientAuth,
  optionalClientAuth,
};

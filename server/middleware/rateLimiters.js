const { rateLimit } = require('express-rate-limit');

const isTest = () => process.env.NODE_ENV === 'test';

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: isTest,
  message: {
    success: false,
    message: 'Too many requests. Please slow down and try again shortly.',
  },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: isTest,
  message: {
    success: false,
    message: 'Too many login attempts. Please wait 15 minutes and try again.',
  },
});

const inquiryLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: isTest,
  message: {
    success: false,
    message: 'You have sent several inquiries recently. Please try again later or reach out on WhatsApp.',
  },
});

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: isTest,
  message: {
    success: false,
    message: 'Too many upload signature requests. Please try again shortly.',
  },
});

const emailCheckLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: isTest,
  message: {
    success: false,
    message: 'Too many email checks. Please wait a moment and try again.',
  },
});

module.exports = {
  apiLimiter,
  authLimiter,
  inquiryLimiter,
  emailCheckLimiter,
  uploadLimiter,
};

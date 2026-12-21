const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');

const sanitizeRequest = require('./middleware/sanitize');
const { apiLimiter } = require('./middleware/rateLimiters');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const clientAuthRoutes = require('./routes/clientAuthRoutes');
const profileRoutes = require('./routes/profileRoutes');
const projectRoutes = require('./routes/projectRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const inquiryRoutes = require('./routes/inquiryRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

const app = express();

// Trust first proxy (required for Render / reverse proxies & accurate rate limiting)
app.set('trust proxy', 1);

// Secure HTTP headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS strictly configured via CLIENT_URL (+ Vercel deployment URLs when hosted together)
const parseAllowedOrigins = () => {
  const configured = (process.env.CLIENT_URL || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);

  for (const vercelHost of [process.env.VERCEL_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL]) {
    if (vercelHost) {
      const url = vercelHost.startsWith('http') ? vercelHost : `https://${vercelHost}`;
      if (!configured.includes(url)) {
        configured.push(url);
      }
    }
  }

  if (process.env.NODE_ENV !== 'production') {
    for (const devOrigin of ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:4173']) {
      if (!configured.includes(devOrigin)) {
        configured.push(devOrigin);
      }
    }
  }

  return configured;
};

const allowedOrigins = parseAllowedOrigins();

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin / server-to-server / curl requests without an Origin header
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/$/, '');
      if (allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Request logging
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

// Body and cookie parsing
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(cookieParser());

// Sanitize incoming payloads against Mongo operator injection & null bytes
app.use(sanitizeRequest);

// Health check endpoint (excluded from rate limiting)
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

// General API rate limiting
app.use('/api', apiLimiter);

// Optional crawler blocking for private standalone admin deployments
if (process.env.NOINDEX === 'true') {
  app.use((_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    next();
  });
}

// API Routes
const adminAuthEnabled = process.env.ALLOW_ADMIN_AUTH !== 'false';
const blockDisabledAdmin = (_req, res) =>
  res.status(404).json({ success: false, message: 'Route not found.' });

if (adminAuthEnabled) {
  app.use('/api/auth', authRoutes);
} else {
  app.use('/api/auth', blockDisabledAdmin);
}

app.use('/api/client-auth', clientAuthRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/inquiries', inquiryRoutes);

if (adminAuthEnabled) {
  app.use('/api/upload', uploadRoutes);
  app.use('/api/admin', dashboardRoutes);
} else {
  app.use('/api/upload', blockDisabledAdmin);
  app.use('/api/admin', blockDisabledAdmin);
}

// 404 & centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;

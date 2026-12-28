const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const config = require('./config/env');

const authRoutes = require('./routes/auth');
const settingsRoutes = require('./routes/settings');
const menuRoutes = require('./routes/menu');
const tableRoutes = require('./routes/tables');
const qrRoutes = require('./routes/qr');
const orderRoutes = require('./routes/orders');
const { reservationsRouter, publicReservationsRouter } = require('./routes/reservations');
const printingRoutes = require('./routes/printing');
const operationsRoutes = require('./routes/operations');
const kitchenRoutes = require('./routes/kitchen');
const reportsRoutes = require('./routes/reports');
const inventoryRoutes = require('./routes/inventory');
const backupRoutes = require('./routes/backup');
const { mongoSanitize } = require('./middleware/sanitize');

const app = express();

app.use(
  helmet({
    contentSecurityPolicy: false,
    frameguard: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const bookingFrameOrigins = [
  "'self'",
  'https://www.jevanrestaurant.in',
  'https://jevanrestaurant.in',
  ...config.allowedOrigins.filter((o) => /^https?:\/\//.test(o)),
];
const bookingCspHeader = `frame-ancestors ${Array.from(new Set(bookingFrameOrigins)).join(' ')};`;

app.use(
  cors({
    origin(origin, cb) {
      // Allow non-browser clients (curl, print relay, Postman) & configured origins
      if (!origin) return cb(null, true);
      if (config.allowedOrigins.includes('*') || config.allowedOrigins.includes(origin)) {
        return cb(null, true);
      }
      // Allow localhost / 127.0.0.1 in development
      if (config.env !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
        return cb(null, true);
      }
      const err = new Error(`Origin ${origin} is not allowed by CORS`);
      err.status = 403;
      return cb(err);
    },
    credentials: true,
  })
);

app.set('trust proxy', 1); // rate limits must see the guest's IP behind Render / Nginx
app.use(express.json({ limit: '2mb' }));
app.use(mongoSanitize);
if (config.env !== 'test') {
  app.use(morgan(config.env === 'production' ? 'combined' : 'dev'));
}

// Baseline global API rate limit (skip health checks & local print relay polling)
if (config.env !== 'test') {
  app.use(
    '/api',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 600,
      standardHeaders: true,
      legacyHeaders: false,
      skip: (req) => req.path === '/health' || req.path.startsWith('/print/relay/') || req.path.startsWith('/sync/'),
      message: { error: 'Too many requests. Please slow down and try again.' },
    })
  );
}

// The test console has demo logins filled in, so it is not served in production.
if (config.env === 'production') {
  app.use(['/test-console', '/test-console.html'], (req, res) => res.sendStatus(404));
}

// Explicit iframe framing policy on booking widget so jevanrestaurant.in can embed it safely
app.use(['/booking', '/booking.html'], (req, res, next) => {
  res.setHeader('Content-Security-Policy', bookingCspHeader);
  next();
});

// Static interactive test console & booking widget
app.use(express.static(path.join(__dirname, '../public')));

app.get('/', (req, res) => {
  res.json({
    service: 'Jevan Restaurant Management System API',
    version: '2.0.0',
    status: 'ok',
    links: {
      health: '/api/health',
      testConsole: config.env === 'production' ? undefined : '/test-console.html',
      bookingWidget: '/booking',
      publicMenu: '/api/menu',
      publicSettings: '/api/settings/public',
      publicAvailability: '/api/public/availability',
    },
  });
});

app.get('/test-console', (req, res) => {
  if (config.env === 'production') return res.sendStatus(404);
  return res.sendFile(path.join(__dirname, '../public/test-console.html'));
});

app.get('/booking', (req, res) => {
  res.setHeader('Content-Security-Policy', bookingCspHeader);
  res.sendFile(path.join(__dirname, '../public/booking.html'));
});

app.get('/api/health', (req, res) => {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const dbState = states[mongoose.connection.readyState] || 'unknown';
  const healthy = mongoose.connection.readyState === 1;
  res.status(healthy || config.env === 'test' ? 200 : 503).json({
    status: healthy ? 'ok' : 'degraded',
    version: '2.0.0',
    database: dbState,
    geofenceRadiusMeters: config.geofence.radiusMeters,
    printerMode: config.printer.mode,
    paperWidth: config.printer.paperWidth,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/public/menu', menuRoutes);
app.use('/api/tables', tableRoutes);
app.use('/api/qr', qrRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/kitchen', kitchenRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/public', publicReservationsRouter);
app.use('/api/reservations', reservationsRouter);
app.use('/api/print', printingRoutes);
app.use('/api', backupRoutes);
app.use('/api', operationsRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: `Endpoint not found: ${req.method} ${req.originalUrl}` });
});

// Error handler
app.use((err, req, res, _next) => {
  if (config.env !== 'test') {
    console.error('[API Error]', err.message);
  }
  const status = err.status || (err.name === 'ValidationError' ? 400 : err.name === 'CastError' ? 400 : 500);
  const message =
    status >= 500 && config.env === 'production'
      ? 'Internal server error'
      : err.message || 'Internal server error';
  res.status(status).json({ error: message });
});

module.exports = app;

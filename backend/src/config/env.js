const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

// Receipts, "today's sales" and booking dates must use restaurant time, even on a UTC cloud server.
process.env.TZ = process.env.TZ || 'Asia/Kolkata';

if (process.env.NODE_ENV === 'production') {
  for (const name of ['JWT_SECRET', 'QR_SECRET', 'PRINT_RELAY_KEY']) {
    const value = process.env[name] || '';
    if (value.length < 24 || /change|jevan-/i.test(value)) {
      throw new Error(`${name} must be a strong private value in production (run: node scripts/generate-secrets.js)`);
    }
  }
}

const parseOrigins = (value) => {
  if (!value) return [];
  return value
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
};

module.exports = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/jevan_restaurant',
  jwtSecret: process.env.JWT_SECRET || 'jevan-jwt-secret-dev-only',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  qrSecret: process.env.QR_SECRET || 'jevan-qr-hmac-secret-dev-only',
  printRelayKey: process.env.PRINT_RELAY_KEY || 'jevan-print-relay-dev-only',
  qrMenuUrl: process.env.QR_MENU_URL || 'https://qr-menu-ordering-app.vercel.app',
  allowedOrigins: parseOrigins(
    process.env.ALLOWED_ORIGINS ||
      [
        'https://www.jevanrestaurant.in',
        'https://jevanrestaurant.in',
        'https://possbilling-jevan.vercel.app',
        'https://captian-app.vercel.app',
        'https://qr-menu-ordering-app.vercel.app',
        'https://jevan-owner-dashboard.vercel.app',
        'http://localhost:5173',
        'http://localhost:5174',
        'http://localhost:5175',
        'http://localhost:5176',
        'http://localhost:3000',
        'http://localhost:5000',
      ].join(',')
  ),
  geofence: {
    lat: Number(process.env.RESTAURANT_LAT) || 18.5204,
    lng: Number(process.env.RESTAURANT_LNG) || 73.8567,
    radiusMeters: Number(process.env.GEOFENCE_RADIUS_METERS) || 300,
    enabled: process.env.GEOFENCE_ENABLED !== 'false',
    accuracyBufferMeters: Number(process.env.ALLOW_ACCURACY_BUFFER_METERS) || 50,
  },
  printer: {
    mode: process.env.PRINT_MODE || 'preview-only',
    billingIp: process.env.BILLING_PRINTER_IP || '192.168.1.100',
    billingPort: Number(process.env.BILLING_PRINTER_PORT) || 9100,
    kitchenIp: process.env.KITCHEN_PRINTER_IP || '192.168.1.101',
    kitchenPort: Number(process.env.KITCHEN_PRINTER_PORT) || 9100,
    paperWidth: process.env.PRINTER_PAPER_WIDTH || '80mm',
    charsPerLine: Number(process.env.PRINTER_CHARS_PER_LINE) || 48,
  },
};

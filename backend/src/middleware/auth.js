const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('../config/env');

const hashRefreshToken = (raw) => crypto.createHash('sha256').update(String(raw)).digest('hex');

function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      restaurantId: user.restaurantId || 'default',
      username: user.username,
      role: user.role,
      displayName: user.displayName,
      allowedPortals: user.allowedPortals || [],
      tv: user.tokenVersion || 0,
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

function generateRefreshToken() {
  return crypto.randomBytes(40).toString('base64url');
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please log in.' });
  }
  try {
    req.user = jwt.verify(token, config.jwtSecret);
    req.restaurantId = req.user.restaurantId || 'default';
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session token.' });
  }
}

function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Authentication required.' });
    // Treat 'admin' as having owner/manager privileges where appropriate
    if (req.user.role === 'admin' && (roles.includes('owner') || roles.includes('manager'))) {
      return next();
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission for this action.' });
    }
    return next();
  };
}

function requireRelayKey(req, res, next) {
  const key = String(req.headers['x-relay-key'] || '');
  const expected = String(config.printRelayKey || '');
  const a = Buffer.from(key);
  const b = Buffer.from(expected);
  if (!expected || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: 'Invalid print relay key.' });
  }
  return next();
}

module.exports = {
  signAuthToken,
  generateRefreshToken,
  hashRefreshToken,
  requireAuth,
  requireRoles,
  requireRelayKey,
};

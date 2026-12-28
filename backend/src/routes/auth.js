const express = require('express');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const RefreshSession = require('../models/RefreshSession');
const Restaurant = require('../models/Restaurant');
const {
  signAuthToken,
  generateRefreshToken,
  hashRefreshToken,
  requireAuth,
  requireRoles,
} = require('../middleware/auth');
const { logAudit } = require('../utils/audit');

const router = express.Router();

const MAX_FAILED_ATTEMPTS = 10;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

async function issueSession(user, req) {
  const token = signAuthToken(user);
  const refreshToken = generateRefreshToken();
  await RefreshSession.create({
    userId: user._id,
    restaurantId: user.restaurantId || 'default',
    tokenHash: hashRefreshToken(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    userAgent: String(req.headers['user-agent'] || '').slice(0, 200),
    ip: req.ip || '',
  });
  return { token, refreshToken };
}

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  skipSuccessfulRequests: true,
  message: { error: 'Too many failed logins. Please wait 15 minutes.' },
});

// GET /api/auth/setup-status — checks if initial owner setup is needed
router.get('/setup-status', async (_req, res, next) => {
  try {
    const userCount = await User.countDocuments();
    return res.json({ needsSetup: userCount === 0, userCount });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/setup — one-time initial owner & restaurant creation (only allowed when 0 users exist!)
router.post('/setup', loginLimiter, async (req, res, next) => {
  try {
    const existing = await User.countDocuments();
    if (existing > 0) {
      return res.status(409).json({ error: 'System is already initialized. Please log in.' });
    }
    const { restaurantName, englishName, address, phone, gstin, fssai, ownerName, username, email, password } = req.body;
    if (!ownerName || !username || !email || !password || String(password).length < 8) {
      return res.status(400).json({ error: 'ownerName, username, email, and an 8+ character password are required.' });
    }

    const passwordHash = await User.hashPassword(String(password));
    const displayName = String(ownerName).trim();
    const initials = displayName.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase() || 'OW';
    const user = await User.create({
      restaurantId: 'default',
      username: String(username).trim().toLowerCase(),
      email: String(email).trim().toLowerCase(),
      passwordHash,
      displayName,
      initials,
      role: 'owner',
      allowedPortals: ['outlets', 'jevan-store', 'pos', 'captain', 'kitchen'],
      phone: phone ? String(phone).trim() : '',
    });

    await Restaurant.findOneAndUpdate(
      { restaurantId: 'default' },
      {
        $set: {
          name: String(restaurantName || englishName || 'Jevan Restaurant').trim(),
          englishName: String(englishName || restaurantName || 'Jevan Restaurant').trim(),
          address: String(address || '').trim(),
          phone: String(phone || '').trim(),
          gstin: String(gstin || '').trim(),
          fssai: String(fssai || '').trim(),
          isConfigured: true,
        },
      },
      { upsert: true, new: true }
    );

    const { token, refreshToken } = await issueSession(user, req);
    req.user = { sub: user._id, restaurantId: user.restaurantId, username: user.username, role: user.role };
    await logAudit(req, 'auth.setup', 'User', user._id, { username: user.username });
    return res.status(201).json({
      token,
      refreshToken,
      user: {
        id: user._id,
        restaurantId: user.restaurantId,
        username: user.username,
        email: user.email,
        displayName: user.displayName,
        initials: user.initials,
        role: user.role,
        allowedPortals: user.allowedPortals,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/login
router.post('/login', loginLimiter, async (req, res, next) => {
  try {
    const rawInput = req.body.username ?? req.body.email;
    if (typeof rawInput !== 'string' || typeof req.body.password !== 'string') {
      return res.status(400).json({ error: 'Please enter both username/email and password.' });
    }
    const rawId = rawInput.trim().toLowerCase();
    const password = req.body.password;
    const portal = req.body.portal ? String(req.body.portal).trim() : null;

    if (!rawId || !password) {
      return res.status(400).json({ error: 'Please enter both username/email and password.' });
    }

    const user = await User.findOne({
      $or: [{ username: rawId }, { email: rawId }],
    }).select('+passwordHash');

    if (user && user.lockedUntil && user.lockedUntil > new Date()) {
      return res.status(423).json({
        error: 'Account temporarily locked after multiple failed attempts. Try again in 15 minutes.',
      });
    }

    if (!user || !(await user.verifyPassword(password))) {
      if (user) {
        user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
        if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
          user.lockedUntil = new Date(Date.now() + LOCK_DURATION_MS);
        }
        await user.save();
      }
      await logAudit(req, 'auth.login_failed', 'User', user?._id || '', { username: rawId });
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    if (user.status === 'Suspended') {
      return res.status(403).json({ error: 'This account is suspended. Contact the owner.' });
    }

    if (portal && Array.isArray(user.allowedPortals) && !user.allowedPortals.includes(portal)) {
      return res.status(403).json({
        error: `Access denied: ${user.displayName} does not have access to the "${portal}" portal.`,
      });
    }

    user.failedLoginAttempts = 0;
    user.lockedUntil = null;
    user.lastLogin = new Date();
    await user.save();

    const { token, refreshToken } = await issueSession(user, req);
    req.user = { sub: user._id, restaurantId: user.restaurantId, username: user.username, role: user.role };
    await logAudit(req, 'auth.login', 'User', user._id, { portal: portal || 'default' });
    return res.json({
      token,
      refreshToken,
      user: {
        id: user._id,
        restaurantId: user.restaurantId || 'default',
        username: user.username,
        email: user.email,
        displayName: user.displayName,
        initials: user.initials,
        role: user.role,
        allowedPortals: user.allowedPortals,
        assignedCounter: user.assignedCounter,
        shiftTiming: user.shiftTiming,
        loggedInPortal: portal || user.allowedPortals[0] || 'pos',
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/refresh — rotates refresh token & issues fresh access token
router.post('/refresh', async (req, res, next) => {
  try {
    const raw = String(req.body.refreshToken || '').trim();
    if (!raw) return res.status(400).json({ error: 'refreshToken is required.' });
    const session = await RefreshSession.findOne({ tokenHash: hashRefreshToken(raw) });
    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      return res.status(401).json({ error: 'Invalid or expired refresh token.' });
    }
    const user = await User.findById(session.userId);
    if (!user || user.status === 'Suspended') {
      return res.status(401).json({ error: 'Account unavailable.' });
    }
    session.revokedAt = new Date();
    await session.save();
    const { token, refreshToken } = await issueSession(user, req);
    return res.json({ token, refreshToken });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/logout — revokes refresh session
router.post('/logout', async (req, res) => {
  try {
    const raw = String(req.body.refreshToken || '').trim();
    if (raw) {
      await RefreshSession.updateOne({ tokenHash: hashRefreshToken(raw) }, { revokedAt: new Date() });
    }
    return res.json({ loggedOut: true });
  } catch {
    return res.json({ loggedOut: true });
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.sub);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    return res.json({ user });
  } catch (err) {
    return next(err);
  }
});

// GET /api/auth/users (Owner/Admin/Manager)
router.get('/users', requireAuth, requireRoles('owner', 'admin', 'manager', 'store-manager'), async (req, res, next) => {
  try {
    const users = await User.find({ restaurantId: req.restaurantId }).sort({ role: 1, displayName: 1 });
    return res.json({ users });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/users (Owner/Admin only)
router.post('/users', requireAuth, requireRoles('owner', 'admin'), async (req, res, next) => {
  try {
    const { username, email, password, displayName, role, allowedPortals, phone, pinCode, shiftTiming, assignedCounter } = req.body;
    if (!username || !email || !password || !displayName) {
      return res.status(400).json({ error: 'username, email, password, and displayName are required.' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    }
    const passwordHash = await User.hashPassword(String(password));
    const initials = String(displayName)
      .trim()
      .split(/\s+/)
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    const user = await User.create({
      restaurantId: req.restaurantId,
      username: String(username).trim().toLowerCase(),
      email: String(email).trim().toLowerCase(),
      passwordHash,
      displayName: String(displayName).trim(),
      initials,
      role: role || 'captain',
      allowedPortals: Array.isArray(allowedPortals) ? allowedPortals : ['captain'],
      phone: phone ? String(phone).trim() : '',
      pinCode: pinCode ? String(pinCode).trim() : '',
      shiftTiming: shiftTiming ? String(shiftTiming).trim() : '11:00 AM - 10:30 PM',
      assignedCounter: assignedCounter ? String(assignedCounter).trim() : '',
    });
    await logAudit(req, 'user.create', 'User', user._id, { username: user.username, role: user.role });
    return res.status(201).json({
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
        allowedPortals: user.allowedPortals,
        status: user.status,
      },
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'A user with that username or email already exists.' });
    }
    return next(err);
  }
});

// PATCH /api/auth/users/:id (Owner/Admin only)
router.patch('/users/:id', requireAuth, requireRoles('owner', 'admin'), async (req, res, next) => {
  try {
    const user = await User.findOne({ _id: req.params.id, restaurantId: req.restaurantId }).select('+passwordHash');
    if (!user) return res.status(404).json({ error: 'User not found.' });
    const { displayName, role, allowedPortals, status, phone, shiftTiming, assignedCounter, password } = req.body;
    if (displayName !== undefined) user.displayName = String(displayName).trim();
    if (role !== undefined) user.role = role;
    if (Array.isArray(allowedPortals)) user.allowedPortals = allowedPortals;
    if (status !== undefined) user.status = status;
    if (phone !== undefined) user.phone = String(phone).trim();
    if (shiftTiming !== undefined) user.shiftTiming = String(shiftTiming).trim();
    if (assignedCounter !== undefined) user.assignedCounter = String(assignedCounter).trim();
    if (password !== undefined && password !== '') {
      if (String(password).length < 8) {
        return res.status(400).json({ error: 'New password must be at least 8 characters long.' });
      }
      user.passwordHash = await User.hashPassword(String(password));
      user.tokenVersion = (user.tokenVersion || 0) + 1;
      await RefreshSession.updateMany({ userId: user._id, revokedAt: null }, { revokedAt: new Date() });
    }
    await user.save();
    await logAudit(req, 'user.update', 'User', user._id, { username: user.username, role: user.role, status: user.status });
    return res.json({
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
        allowedPortals: user.allowedPortals,
        status: user.status,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/auth/users/:id (Owner only — cannot delete self)
router.delete('/users/:id', requireAuth, requireRoles('owner'), async (req, res, next) => {
  try {
    if (req.params.id === req.user.sub) {
      return res.status(400).json({ error: 'You cannot delete your own account.' });
    }
    const deleted = await User.findOneAndDelete({ _id: req.params.id, restaurantId: req.restaurantId });
    if (!deleted) return res.status(404).json({ error: 'User not found.' });
    await RefreshSession.deleteMany({ userId: deleted._id });
    await logAudit(req, 'user.delete', 'User', deleted._id, { username: deleted.username });
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/change-password (Self-service)
router.post('/change-password', requireAuth, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || String(newPassword).length < 8) {
      return res.status(400).json({ error: 'Current password and an 8+ character new password are required.' });
    }
    const user = await User.findById(req.user.sub).select('+passwordHash');
    if (!user || !(await user.verifyPassword(String(currentPassword)))) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }
    user.passwordHash = await User.hashPassword(String(newPassword));
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();
    await RefreshSession.updateMany({ userId: user._id, revokedAt: null }, { revokedAt: new Date() });
    await logAudit(req, 'auth.change_password', 'User', user._id);
    return res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

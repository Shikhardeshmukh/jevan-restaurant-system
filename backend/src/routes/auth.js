const express = require('express');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const { signAuthToken, requireAuth, requireRoles } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/login
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  skipSuccessfulRequests: true,
  message: { error: 'Too many failed logins. Please wait 15 minutes.' },
});

router.post('/login', loginLimiter, async (req, res, next) => {
  try {
    const rawId = String(req.body.username || req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const portal = req.body.portal ? String(req.body.portal).trim() : null;

    if (!rawId || !password) {
      return res.status(400).json({ error: 'Please enter both username/email and password.' });
    }

    const user = await User.findOne({
      $or: [{ username: rawId }, { email: rawId }],
    }).select('+passwordHash');

    if (!user || !(await user.verifyPassword(password))) {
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

    user.lastLogin = new Date();
    await user.save();

    const token = signAuthToken(user);
    return res.json({
      token,
      user: {
        id: user._id,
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

// GET /api/auth/users (Owner/Manager)
router.get('/users', requireAuth, requireRoles('owner', 'manager', 'store-manager'), async (req, res, next) => {
  try {
    const users = await User.find().sort({ role: 1, displayName: 1 });
    return res.json({ users });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/users (Owner only)
router.post('/users', requireAuth, requireRoles('owner'), async (req, res, next) => {
  try {
    const { username, email, password, displayName, role, allowedPortals, phone, pinCode } = req.body;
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
      username: String(username).trim().toLowerCase(),
      email: String(email).trim().toLowerCase(),
      passwordHash,
      displayName: String(displayName).trim(),
      initials,
      role: role || 'captain',
      allowedPortals: Array.isArray(allowedPortals) ? allowedPortals : ['captain'],
      phone: phone ? String(phone).trim() : '',
      pinCode: pinCode ? String(pinCode).trim() : '',
    });
    return res.status(201).json({
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
        allowedPortals: user.allowedPortals,
      },
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'A user with that username or email already exists.' });
    }
    return next(err);
  }
});

// PATCH /api/auth/users/:id (Owner only — update status, role, portals, or reset password)
router.patch('/users/:id', requireAuth, requireRoles('owner'), async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('+passwordHash');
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
    }
    await user.save();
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
    await user.save();
    return res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

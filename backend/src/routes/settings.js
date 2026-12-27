const express = require('express');
const Settings = require('../models/Settings');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { emitEvent } = require('../services/socketService');

const router = express.Router();

async function getOrCreateSettings() {
  let doc = await Settings.findOne({ key: 'default' });
  if (!doc) doc = await Settings.create({ key: 'default' });
  return doc;
}

// GET /api/settings/public (non-sensitive restaurant + geofence info for QR Menu & Website)
router.get('/public', async (req, res, next) => {
  try {
    const s = await getOrCreateSettings();
    return res.json({
      restaurantName: s.restaurantName,
      restaurantEnglishName: s.restaurantEnglishName,
      tagline: s.tagline,
      address: s.address,
      phone: s.phone,
      email: s.email,
      websiteUrl: s.websiteUrl,
      openingTime: s.openingTime,
      closingTime: s.closingTime,
      currencySymbol: s.currencySymbol,
      cgstRate: s.cgstRate,
      sgstRate: s.sgstRate,
      geofence: {
        enabled: s.geofence.enabled,
        lat: s.geofence.lat,
        lng: s.geofence.lng,
        radiusMeters: s.geofence.radiusMeters,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/settings (authenticated staff)
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    return res.json({ settings });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/settings (Owner / Manager / Cashier for printer IP)
router.put('/', requireAuth, requireRoles('owner', 'manager', 'store-manager', 'cashier'), async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    const allowedFields = [
      'restaurantName',
      'restaurantEnglishName',
      'tagline',
      'address',
      'phone',
      'email',
      'websiteUrl',
      'qrMenuUrl',
      'gstin',
      'fssai',
      'cgstRate',
      'sgstRate',
      'serviceChargeRate',
      'invoicePrefix',
      'kotPrefix',
      'soundAlerts',
      'openingTime',
      'closingTime',
      'bookingSlotMinutes',
    ];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) settings[field] = req.body[field];
    }

    if (req.body.geofence) {
      const g = req.body.geofence;
      if (g.enabled !== undefined) settings.geofence.enabled = Boolean(g.enabled);
      if (g.lat !== undefined) settings.geofence.lat = Number(g.lat);
      if (g.lng !== undefined) settings.geofence.lng = Number(g.lng);
      if (g.radiusMeters !== undefined) settings.geofence.radiusMeters = Math.max(20, Number(g.radiusMeters));
      if (g.accuracyBufferMeters !== undefined) {
        settings.geofence.accuracyBufferMeters = Math.max(0, Number(g.accuracyBufferMeters));
      }
    }

    if (req.body.printing) {
      const p = req.body.printing;
      if (p.mode) settings.printing.mode = p.mode;
      if (p.footerMessage !== undefined) settings.printing.footerMessage = p.footerMessage;
      if (p.upiId !== undefined) settings.printing.upiId = p.upiId;
      if (Array.isArray(p.printers)) settings.printing.printers = p.printers;
    }

    await settings.save();
    emitEvent('settings:updated', {
      geofence: settings.geofence,
      printing: { mode: settings.printing.mode, printers: settings.printing.printers },
    });
    return res.json({ settings, message: 'Settings saved to MongoDB.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
module.exports.getOrCreateSettings = getOrCreateSettings;

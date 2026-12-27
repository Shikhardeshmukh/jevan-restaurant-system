const express = require('express');
const MenuItem = require('../models/MenuItem');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { emitEvent } = require('../services/socketService');

const router = express.Router();

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const MENU_FIELDS = [
  'code', 'shortCode', 'name', 'marathiName', 'category', 'description',
  'price', 'halfPrice', 'hasPortions', 'veg', 'available', 'popular',
  'emoji', 'image', 'tag', 'badge', 'rating', 'spicy', 'weight',
  'halfWeight', 'badges', 'components', 'kitchenStation',
];
const pickMenuFields = (body = {}) => {
  const out = {};
  for (const k of MENU_FIELDS) {
    if (body[k] !== undefined) out[k] = body[k];
  }
  return out;
};

// GET /api/menu (public or authenticated; supports ?category=&search=&availableOnly=true)
router.get('/', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.category && req.query.category !== 'All') {
      filter.category = String(req.query.category);
    }
    if (req.query.availableOnly === 'true') {
      filter.available = true;
    }
    if (req.query.veg === 'true') {
      filter.veg = true;
    }
    if (req.query.search) {
      const q = escapeRegex(String(req.query.search).trim().slice(0, 80));
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { category: { $regex: q, $options: 'i' } },
        { shortCode: { $regex: q, $options: 'i' } },
      ];
    }

    const items = await MenuItem.find(filter).sort({ popular: -1, category: 1, name: 1 });
    const categories = ['All', ...(await MenuItem.distinct('category'))];
    return res.json({ items, categories });
  } catch (err) {
    return next(err);
  }
});

// POST /api/menu (Owner/Manager)
router.post('/', requireAuth, requireRoles('owner', 'manager', 'store-manager'), async (req, res, next) => {
  try {
    const item = await MenuItem.create(pickMenuFields(req.body));
    emitEvent('menu:updated', { action: 'created', item });
    return res.status(201).json({ item });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/menu/:id
router.put('/:id', requireAuth, requireRoles('owner', 'manager', 'store-manager', 'cashier'), async (req, res, next) => {
  try {
    const item = await MenuItem.findByIdAndUpdate(req.params.id, pickMenuFields(req.body), {
      new: true,
      runValidators: true,
    });
    if (!item) return res.status(404).json({ error: 'Menu item not found.' });
    emitEvent('menu:updated', { action: 'updated', item });
    return res.json({ item });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/menu/:id/toggle (Item On/Off from POS or Owner Dashboard)
router.patch('/:id/toggle', requireAuth, requireRoles('owner', 'manager', 'store-manager', 'cashier'), async (req, res, next) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Menu item not found.' });
    item.available = req.body.available !== undefined ? Boolean(req.body.available) : !item.available;
    await item.save();
    emitEvent('menu:updated', { action: 'toggled', item });
    return res.json({ item });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/menu/:id
router.delete('/:id', requireAuth, requireRoles('owner', 'manager', 'store-manager'), async (req, res, next) => {
  try {
    const item = await MenuItem.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ error: 'Menu item not found.' });
    emitEvent('menu:updated', { action: 'deleted', id: req.params.id });
    return res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

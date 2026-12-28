const express = require('express');
const crypto = require('crypto');
const AuditLog = require('../models/AuditLog');
const SyncEvent = require('../models/SyncEvent');
const Restaurant = require('../models/Restaurant');
const Settings = require('../models/Settings');
const Table = require('../models/Table');
const MenuItem = require('../models/MenuItem');
const Order = require('../models/Order');
const Reservation = require('../models/Reservation');
const { Customer, InventoryItem, TaxRule, DiscountRule } = require('../models/Operations');
const { Supplier, PurchaseOrder, Expense, StockMovement, DayClosing } = require('../models/InventoryExtended');
const { requireAuth, requireRoles, requireRelayKey } = require('../middleware/auth');
const { logAudit } = require('../utils/audit');

const router = express.Router();

// GET /api/audit-logs (Owner/Admin/Manager)
router.get('/audit-logs', requireAuth, requireRoles('owner', 'admin', 'manager', 'store-manager'), async (req, res, next) => {
  try {
    const limit = Math.min(200, Number(req.query.limit) || 100);
    const filter = { restaurantId: req.restaurantId };
    if (req.query.entity) filter.entity = String(req.query.entity);
    const logs = await AuditLog.find(filter).sort({ createdAt: -1 }).limit(limit);
    return res.json({ logs });
  } catch (err) {
    return next(err);
  }
});

// GET /api/backup/status
router.get('/backup/status', requireAuth, requireRoles('owner', 'admin', 'manager'), async (req, res, next) => {
  try {
    const [orders, menu, tables, reservations, customers, expenses, auditLogs] = await Promise.all([
      Order.countDocuments({ restaurantId: req.restaurantId }),
      MenuItem.countDocuments(),
      Table.countDocuments(),
      Reservation.countDocuments(),
      Customer.countDocuments(),
      Expense.countDocuments({ restaurantId: req.restaurantId }),
      AuditLog.countDocuments({ restaurantId: req.restaurantId }),
    ]);
    return res.json({
      restaurantId: req.restaurantId,
      counts: { orders, menu, tables, reservations, customers, expenses, auditLogs },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/backup/export (Owner/Admin only — excludes password hashes & tokens!)
router.get('/backup/export', requireAuth, requireRoles('owner', 'admin'), async (req, res, next) => {
  try {
    const tenant = { restaurantId: req.restaurantId };
    const [
      restaurant,
      settings,
      tables,
      menuItems,
      orders,
      reservations,
      customers,
      inventory,
      suppliers,
      purchases,
      expenses,
      movements,
      dayClosings,
      taxRules,
      discountRules,
    ] = await Promise.all([
      Restaurant.findOne(tenant),
      Settings.findOne({ key: 'default' }),
      Table.find().select('-qrToken'),
      MenuItem.find(),
      Order.find(tenant).sort({ createdAt: -1 }).limit(5000),
      Reservation.find().sort({ date: -1 }).limit(2000),
      Customer.find(),
      InventoryItem.find(),
      Supplier.find(tenant),
      PurchaseOrder.find(tenant),
      Expense.find(tenant),
      StockMovement.find(tenant).limit(5000),
      DayClosing.find(tenant),
      TaxRule.find(),
      DiscountRule.find(),
    ]);

    await logAudit(req, 'backup.export', 'Backup', req.restaurantId, { orders: orders.length, menuItems: menuItems.length });
    res.setHeader('Content-Disposition', `attachment; filename="jevan-backup-${new Date().toISOString().slice(0, 10)}.json"`);
    return res.json({
      exportedAt: new Date().toISOString(),
      restaurantId: req.restaurantId,
      version: '2.0',
      data: {
        restaurant,
        settings,
        tables,
        menuItems,
        orders,
        reservations,
        customers,
        inventory,
        suppliers,
        purchases,
        expenses,
        movements,
        dayClosings,
        taxRules,
        discountRules,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// ---- CLOUD-TO-LOCAL SYNC QUEUE (authenticated with X-Relay-Key for outbound local agent) ----
router.get('/sync/pending', requireRelayKey, async (req, res, next) => {
  try {
    const events = await SyncEvent.find({ status: { $in: ['pending', 'failed'] }, attempts: { $lt: 10 } })
      .sort({ createdAt: 1 })
      .limit(50);
    return res.json({ events });
  } catch (err) {
    return next(err);
  }
});

router.post('/sync/events', requireRelayKey, async (req, res, next) => {
  try {
    const { eventId, type, payload, restaurantId = 'default' } = req.body;
    if (!type || !payload) return res.status(400).json({ error: 'type and payload are required.' });
    const id = eventId || `evt-${crypto.randomBytes(12).toString('hex')}`;
    const existing = await SyncEvent.findOne({ eventId: id });
    if (existing) return res.json({ event: existing, duplicate: true });
    const event = await SyncEvent.create({ restaurantId, eventId: id, type, payload, status: 'pending' });
    return res.status(201).json({ event, duplicate: false });
  } catch (err) {
    return next(err);
  }
});

router.post('/sync/:eventId/ack', requireRelayKey, async (req, res, next) => {
  try {
    const { success = true, errorMessage = '' } = req.body;
    const event = await SyncEvent.findOne({ eventId: req.params.eventId });
    if (!event) return res.status(404).json({ error: 'SyncEvent not found.' });
    event.attempts += 1;
    if (success) {
      event.status = 'acked';
      event.ackedAt = new Date();
      event.lastError = '';
    } else {
      event.status = 'failed';
      event.lastError = String(errorMessage).slice(0, 300);
    }
    await event.save();
    return res.json({ event });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

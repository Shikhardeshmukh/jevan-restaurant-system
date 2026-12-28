const express = require('express');
const Order = require('../models/Order');
const KitchenStation = require('../models/KitchenStation');
const { Alert } = require('../models/Operations');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { emitEvent } = require('../services/socketService');
const { logAudit } = require('../utils/audit');

const router = express.Router();

const ACTIVE_KDS_STATUSES = ['new', 'accepted', 'preparing', 'ready'];
const HISTORY_KDS_STATUSES = ['served', 'billing', 'completed', 'rejected', 'cancelled'];
const KDS_ROLES = ['owner', 'admin', 'manager', 'store-manager', 'cashier', 'kitchen', 'captain'];

const ALLOWED_TRANSITIONS = {
  new: ['accepted', 'preparing', 'rejected'],
  accepted: ['preparing', 'ready', 'rejected'],
  preparing: ['ready', 'rejected'],
  ready: ['served', 'preparing'],
  served: ['billing', 'completed'],
};

// GET /api/kitchen/orders?status=active|history&station=all&search=
router.get('/orders', requireAuth, requireRoles(...KDS_ROLES), async (req, res, next) => {
  try {
    const mode = req.query.status === 'history' ? 'history' : 'active';
    const filter = {
      restaurantId: req.restaurantId,
      status: { $in: mode === 'history' ? HISTORY_KDS_STATUSES : ACTIVE_KDS_STATUSES },
    };
    if (req.query.search) {
      const q = String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 60);
      filter.$or = [
        { kotNo: { $regex: q, $options: 'i' } },
        { tableId: { $regex: q, $options: 'i' } },
        { customerName: { $regex: q, $options: 'i' } },
        { serverName: { $regex: q, $options: 'i' } },
      ];
    }

    const limit = Math.min(200, Number(req.query.limit) || (mode === 'history' ? 60 : 120));
    let orders = await Order.find(filter)
      .sort(mode === 'history' ? { updatedAt: -1 } : { priority: -1, createdAt: 1 })
      .limit(limit);

    const station = req.query.station ? String(req.query.station).trim().toLowerCase() : 'all';
    if (station && station !== 'all') {
      const stationDoc = await KitchenStation.findOne({ restaurantId: req.restaurantId, code: station });
      const cats = stationDoc?.categories || [];
      if (cats.length > 0) {
        orders = orders.filter((o) =>
          (o.items || []).some((i) => i.status !== 'cancelled' && cats.includes(i.category))
        );
      }
    }

    return res.json({ orders, count: orders.length });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/kitchen/orders/:id/status  (strict NEW -> ACCEPTED -> PREPARING -> READY -> SERVED / REJECTED)
router.patch('/orders/:id/status', requireAuth, requireRoles(...KDS_ROLES), async (req, res, next) => {
  try {
    const nextStatus = String(req.body.status || '').trim();
    const reason = String(req.body.reason || '').trim().slice(0, 240);
    const order = await Order.findOne({ _id: req.params.id, restaurantId: req.restaurantId });
    if (!order) return res.status(404).json({ error: 'Order not found.' });

    const allowed = ALLOWED_TRANSITIONS[order.status] || [];
    if (order.status !== nextStatus && !allowed.includes(nextStatus)) {
      return res.status(409).json({
        error: `Invalid kitchen transition: ${order.status} -> ${nextStatus}. Allowed: ${allowed.join(', ') || 'none'}.`,
      });
    }

    if (nextStatus === 'rejected') {
      if (!['owner', 'admin', 'manager', 'store-manager', 'cashier', 'kitchen'].includes(req.user.role)) {
        return res.status(403).json({ error: 'Not authorized to reject kitchen orders.' });
      }
      if (!reason) return res.status(400).json({ error: 'A rejection reason is required.' });
      order.rejectedReason = reason;
    }

    const now = new Date();
    order.status = nextStatus;
    if (nextStatus === 'accepted') {
      order.acceptedAt = order.acceptedAt || now;
      order.syncStatus = 'kitchen-acked';
    } else if (nextStatus === 'preparing') {
      order.acceptedAt = order.acceptedAt || now;
      order.preparingAt = order.preparingAt || now;
      order.syncStatus = 'kitchen-acked';
    } else if (nextStatus === 'ready') {
      order.readyAt = now;
    } else if (nextStatus === 'served') {
      order.servedAt = now;
    }

    await order.save();

    if (nextStatus === 'ready') {
      await Alert.create({
        title: `Order Ready · ${order.kotNo}`,
        description: `${order.tableLabel || order.tableId || order.orderType} is ready for pickup.`,
        category: 'Kitchen',
        severity: 'info',
        sourceLabel: 'KDS',
        tableId: order.tableId,
      });
      emitEvent('kds:ready', {
        orderId: order._id,
        kotNo: order.kotNo,
        tableId: order.tableId,
        tableLabel: order.tableLabel,
        serverName: order.serverName,
        source: order.source,
        readyAt: order.readyAt,
      });
    } else if (nextStatus === 'rejected') {
      await Alert.create({
        title: `Order Rejected · ${order.kotNo}`,
        description: `${order.tableLabel || order.tableId}: ${reason}`,
        category: 'Kitchen',
        severity: 'critical',
        sourceLabel: 'KDS',
        tableId: order.tableId,
      });
    }

    await logAudit(req, `kds.${nextStatus}`, 'Order', order._id, {
      kotNo: order.kotNo,
      tableId: order.tableId,
      reason: reason || undefined,
    });
    emitEvent('order:updated', { order });
    return res.json({ order });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/kitchen/orders/:id/priority
router.patch('/orders/:id/priority', requireAuth, requireRoles(...KDS_ROLES), async (req, res, next) => {
  try {
    const priority = req.body.priority === 'urgent' ? 'urgent' : 'normal';
    const order = await Order.findOneAndUpdate(
      { _id: req.params.id, restaurantId: req.restaurantId },
      { priority },
      { new: true }
    );
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    await logAudit(req, 'kds.priority', 'Order', order._id, { kotNo: order.kotNo, priority });
    emitEvent('order:updated', { order });
    return res.json({ order });
  } catch (err) {
    return next(err);
  }
});

// GET /api/kitchen/stations
router.get('/stations', requireAuth, async (req, res, next) => {
  try {
    const stations = await KitchenStation.find({ restaurantId: req.restaurantId, active: true }).sort({ sortOrder: 1, name: 1 });
    return res.json({ stations });
  } catch (err) {
    return next(err);
  }
});

// POST /api/kitchen/stations (Owner/Manager)
router.post('/stations', requireAuth, requireRoles('owner', 'admin', 'manager', 'store-manager'), async (req, res, next) => {
  try {
    const code = String(req.body.code || '').trim().toLowerCase().replace(/[^a-z0-9-_]/g, '');
    const name = String(req.body.name || '').trim();
    if (!code || !name) return res.status(400).json({ error: 'code and name are required.' });
    const categories = Array.isArray(req.body.categories) ? req.body.categories.map(String) : [];
    const station = await KitchenStation.findOneAndUpdate(
      { restaurantId: req.restaurantId, code },
      { name, categories, active: req.body.active !== false, sortOrder: Number(req.body.sortOrder) || 0 },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    await logAudit(req, 'kitchen.station.upsert', 'KitchenStation', station._id, { code, name, categories });
    return res.status(201).json({ station });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

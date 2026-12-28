const express = require('express');
const rateLimit = require('express-rate-limit');
const Order = require('../models/Order');
const Table = require('../models/Table');
const Reservation = require('../models/Reservation');
const MenuItem = require('../models/MenuItem');
const {
  WaiterCall,
  Customer,
  TaxRule,
  DiscountRule,
  Alert,
  CashFlow,
  Feedback,
  InventoryItem,
  PrintJob,
} = require('../models/Operations');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { emitEvent } = require('../services/socketService');
const { localDate } = require('../services/bookingRules');

const router = express.Router();

const feedbackLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many feedback submissions. Please try again later.' },
});

// GET /api/dashboard/summary (Powers Owner Dashboard KPIs & Live Summary)
router.get('/dashboard/summary', requireAuth, async (req, res, next) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      tables,
      todayOrders,
      activeOrders,
      todayReservations,
      pendingWaiterCalls,
      unreadAlerts,
      lowStockItems,
      recentPrintJobs,
      menuCount,
    ] = await Promise.all([
      Table.find(),
      Order.find({ createdAt: { $gte: startOfToday } }),
      Order.find({ status: { $in: ['new', 'preparing', 'ready', 'billing'] } }).sort({ createdAt: -1 }),
      Reservation.find({ date: localDate() }),
      WaiterCall.find({ status: 'pending' }).sort({ createdAt: -1 }),
      Alert.find({ isResolved: false }).sort({ createdAt: -1 }).limit(30),
      InventoryItem.find({ $expr: { $lte: ['$availableQty', '$minStockLevel'] } }),
      PrintJob.find().sort({ createdAt: -1 }).limit(10),
      MenuItem.countDocuments(),
    ]);

    const completed = todayOrders.filter((o) => o.status === 'completed');
    const totalRevenue = completed.reduce((s, o) => s + (o.grandTotal || 0), 0);
    const totalTax = completed.reduce((s, o) => s + (o.cgst || 0) + (o.sgst || 0), 0);
    const totalDiscount = completed.reduce((s, o) => s + (o.discount || 0), 0);
    const avgOrderValue = completed.length ? Math.round(totalRevenue / completed.length) : 0;

    return res.json({
      kpis: {
        totalRevenue,
        totalOrders: todayOrders.length,
        completedOrders: completed.length,
        activeOrdersCount: activeOrders.length,
        avgOrderValue,
        totalTax: Math.round(totalTax * 100) / 100,
        totalDiscount: Math.round(totalDiscount * 100) / 100,
        menuCount,
      },
      tables: {
        total: tables.length,
        available: tables.filter((t) => t.status === 'blank').length,
        occupied: tables.filter((t) => ['running', 'kot', 'printed'].includes(t.status)).length,
        paid: tables.filter((t) => t.status === 'paid').length,
      },
      reservationsToday: todayReservations.length,
      pendingWaiterCalls,
      activeOrders,
      alerts: unreadAlerts,
      lowStockItems,
      recentPrintJobs,
    });
  } catch (err) {
    return next(err);
  }
});

// Waiter Calls
router.get('/waiter-calls', requireAuth, async (req, res, next) => {
  try {
    const calls = await WaiterCall.find({ status: { $ne: 'resolved' } }).sort({ createdAt: -1 }).limit(30);
    return res.json({ calls });
  } catch (err) {
    return next(err);
  }
});

router.patch('/waiter-calls/:id', requireAuth, async (req, res, next) => {
  try {
    const call = await WaiterCall.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status || 'resolved', handledBy: req.user.displayName || '' },
      { new: true, runValidators: true }
    );
    if (!call) return res.status(404).json({ error: 'Waiter call not found.' });
    emitEvent('waiter:updated', call);
    return res.json({ call });
  } catch (err) {
    return next(err);
  }
});

// Alerts
router.get('/alerts', requireAuth, async (req, res, next) => {
  try {
    const alerts = await Alert.find().sort({ createdAt: -1 }).limit(50);
    return res.json({ alerts });
  } catch (err) {
    return next(err);
  }
});

router.patch('/alerts/:id/read', requireAuth, async (req, res, next) => {
  try {
    const alert = await Alert.findByIdAndUpdate(req.params.id, { isRead: true }, { new: true });
    return res.json({ alert });
  } catch (err) {
    return next(err);
  }
});

router.patch('/alerts/:id', requireAuth, async (req, res, next) => {
  try {
    const update = {};
    for (const key of ['isRead', 'isResolved']) if (req.body[key] !== undefined) update[key] = Boolean(req.body[key]);
    const alert = await Alert.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!alert) return res.status(404).json({ error: 'Alert not found.' });
    return res.json({ alert });
  } catch (err) {
    return next(err);
  }
});

router.delete('/alerts/:id', requireAuth, requireRoles('owner', 'manager', 'store-manager', 'cashier'), async (req, res, next) => {
  try {
    await Alert.findByIdAndDelete(req.params.id);
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

// Customers
router.get('/customers', requireAuth, async (req, res, next) => {
  try {
    const customers = await Customer.find().sort({ totalSpend: -1 });
    return res.json({ customers });
  } catch (err) {
    return next(err);
  }
});

router.post('/customers', requireAuth, requireRoles('owner', 'manager', 'store-manager', 'cashier'), async (req, res, next) => {
  try {
    const { name, phone, email, address, locality, tier, favoriteDish, preferredChannel, gstNumber, notes } = req.body;
    if (!name || !phone) return res.status(400).json({ error: 'name and phone are required.' });
    const customer = await Customer.create({
      name: String(name).trim(),
      phone: String(phone).trim(),
      email: email ? String(email).trim() : '',
      address: address ? String(address).trim() : '',
      locality: locality ? String(locality).trim() : '',
      tier: tier || 'New',
      favoriteDish: favoriteDish ? String(favoriteDish).trim() : '',
      preferredChannel: preferredChannel || 'Dine In',
      gstNumber: gstNumber ? String(gstNumber).trim() : '',
      notes: notes ? String(notes).trim().slice(0, 500) : '',
    });
    return res.status(201).json({ customer });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'Customer with this phone already exists.' });
    return next(err);
  }
});

// Taxes & Discounts
router.get('/taxes', requireAuth, async (req, res, next) => {
  try {
    const taxes = await TaxRule.find().sort({ code: 1 });
    return res.json({ taxes });
  } catch (err) {
    return next(err);
  }
});

router.post('/taxes', requireAuth, requireRoles('owner', 'admin', 'manager', 'store-manager'), async (req, res, next) => {
  try {
    const { name, code, rate, type, applicability, isActive, description } = req.body;
    if (!name || !code || rate === undefined) return res.status(400).json({ error: 'name, code, and rate are required.' });
    const tax = await TaxRule.create({
      name: String(name).trim(),
      code: String(code).trim().toUpperCase(),
      rate: Number(rate),
      type: type || 'percentage',
      applicability: applicability || 'All',
      isActive: isActive !== false,
      description: String(description || '').slice(0, 200),
    });
    return res.status(201).json({ tax });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'Tax code already exists.' });
    return next(err);
  }
});

router.delete('/taxes/:id', requireAuth, requireRoles('owner', 'admin'), async (req, res, next) => {
  try {
    await TaxRule.findByIdAndDelete(req.params.id);
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

router.get('/discounts', requireAuth, async (req, res, next) => {
  try {
    const discounts = await DiscountRule.find().sort({ code: 1 });
    return res.json({ discounts });
  } catch (err) {
    return next(err);
  }
});

router.post('/discounts', requireAuth, requireRoles('owner', 'admin', 'manager', 'store-manager'), async (req, res, next) => {
  try {
    const { name, code, type, value, minOrderAmount, maxDiscountCap, applicability, isActive, description } = req.body;
    if (!name || !code || value === undefined) return res.status(400).json({ error: 'name, code, and value are required.' });
    const discount = await DiscountRule.create({
      name: String(name).trim(),
      code: String(code).trim().toUpperCase(),
      type: type || 'percentage',
      value: Number(value),
      minOrderAmount: Number(minOrderAmount) || 0,
      maxDiscountCap: maxDiscountCap != null ? Number(maxDiscountCap) : null,
      applicability: applicability || 'All',
      isActive: isActive !== false,
      description: String(description || '').slice(0, 200),
    });
    return res.status(201).json({ discount });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'Discount code already exists.' });
    return next(err);
  }
});

router.delete('/discounts/:id', requireAuth, requireRoles('owner', 'admin'), async (req, res, next) => {
  try {
    await DiscountRule.findByIdAndDelete(req.params.id);
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

// CashFlow
router.get('/cashflow', requireAuth, async (req, res, next) => {
  try {
    const entries = await CashFlow.find().sort({ createdAt: -1 }).limit(100);
    return res.json({ entries });
  } catch (err) {
    return next(err);
  }
});

router.post('/cashflow', requireAuth, requireRoles('owner', 'admin', 'manager', 'store-manager', 'cashier'), async (req, res, next) => {
  try {
    const { category, flowDirection, channel, paymentMode, referenceNo, customerOrParty, note, amount } = req.body;
    const num = Number(amount);
    if (!['in', 'out'].includes(flowDirection) || !Number.isFinite(num) || num <= 0) {
      return res.status(400).json({ error: 'flowDirection (in/out) and positive amount are required.' });
    }
    const entry = await CashFlow.create({
      voucherNo: `CF-${Date.now().toString().slice(-6)}`,
      category: String(category || 'Counter').trim(),
      flowDirection,
      channel: String(channel || 'Counter').trim(),
      paymentMode: String(paymentMode || 'Cash').trim(),
      referenceNo: String(referenceNo || '').trim(),
      customerOrParty: String(customerOrParty || '').trim(),
      note: String(note || '').slice(0, 250),
      handledBy: req.user.displayName || req.user.username,
      amount: Math.round(num * 100) / 100,
    });
    return res.status(201).json({ entry });
  } catch (err) {
    return next(err);
  }
});

// Feedback (public POST with rate limit & field whitelist, staff GET)
router.get('/feedback', requireAuth, async (req, res, next) => {
  try {
    const feedback = await Feedback.find().sort({ createdAt: -1 }).limit(100);
    return res.json({ feedback });
  } catch (err) {
    return next(err);
  }
});

router.post('/feedback', feedbackLimiter, async (req, res, next) => {
  try {
    const rating = Number(req.body.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be an integer between 1 and 5.' });
    }
    const item = await Feedback.create({
      customerName: String(req.body.customerName || 'Guest').trim().slice(0, 80),
      customerPhone: String(req.body.customerPhone || '').trim().slice(0, 20),
      rating,
      comment: String(req.body.comment || '').trim().slice(0, 1000),
      favoriteDish: String(req.body.favoriteDish || '').trim().slice(0, 100),
      orderType: String(req.body.orderType || 'Dine In').trim().slice(0, 30),
      billNo: String(req.body.billNo || '').trim().slice(0, 30),
    });
    return res.status(201).json({ feedback: item });
  } catch (err) {
    return next(err);
  }
});

// Inventory
router.get('/inventory', requireAuth, async (req, res, next) => {
  try {
    const items = await InventoryItem.find().sort({ name: 1 });
    return res.json({ items });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

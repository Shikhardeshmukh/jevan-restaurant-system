const express = require('express');
const Order = require('../models/Order');
const { CashFlow } = require('../models/Operations');
const { Expense, DayClosing, PurchaseOrder } = require('../models/InventoryExtended');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { localDate } = require('../services/bookingRules');
const { logAudit } = require('../utils/audit');

const router = express.Router();
const REPORT_ROLES = ['owner', 'admin', 'manager', 'store-manager', 'cashier'];

function parseRange(query = {}) {
  const today = localDate();
  const range = String(query.range || 'today');
  let start = new Date();
  start.setHours(0, 0, 0, 0);
  let end = new Date();
  end.setHours(23, 59, 59, 999);

  if (query.from && query.to) {
    start = new Date(`${query.from}T00:00:00`);
    end = new Date(`${query.to}T23:59:59.999`);
  } else if (range === 'week' || range === '7d') {
    start.setDate(start.getDate() - 6);
  } else if (range === 'month' || range === '30d') {
    start.setDate(start.getDate() - 29);
  } else if (range === 'yesterday') {
    start.setDate(start.getDate() - 1);
    end.setDate(end.getDate() - 1);
  }
  return { start, end, fromDate: localDate(start), toDate: localDate(end), today };
}

const r2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

// GET /api/reports/overview?range=today|week|month|yesterday&from=YYYY-MM-DD&to=YYYY-MM-DD
router.get('/overview', requireAuth, requireRoles(...REPORT_ROLES), async (req, res, next) => {
  try {
    const { start, end, fromDate, toDate } = parseRange(req.query);
    const tenant = { restaurantId: req.restaurantId };

    const [orders, expenses, purchases] = await Promise.all([
      Order.find({ ...tenant, createdAt: { $gte: start, $lte: end } }),
      Expense.find({ ...tenant, date: { $gte: fromDate, $lte: toDate } }),
      PurchaseOrder.find({ ...tenant, createdAt: { $gte: start, $lte: end }, status: { $ne: 'cancelled' } }),
    ]);

    const completed = orders.filter((o) => o.status === 'completed');
    const cancelled = orders.filter((o) => ['cancelled', 'rejected'].includes(o.status));
    const active = orders.filter((o) => ['new', 'accepted', 'preparing', 'ready', 'served', 'billing'].includes(o.status));

    const totalRevenue = r2(completed.reduce((s, o) => s + (o.grandTotal || 0), 0));
    const totalSubtotal = r2(completed.reduce((s, o) => s + (o.subtotal || 0), 0));
    const totalDiscount = r2(completed.reduce((s, o) => s + (o.discount || 0), 0));
    const totalCgst = r2(completed.reduce((s, o) => s + (o.cgst || 0), 0));
    const totalSgst = r2(completed.reduce((s, o) => s + (o.sgst || 0), 0));
    const totalTax = r2(totalCgst + totalSgst);
    const avgOrderValue = completed.length ? r2(totalRevenue / completed.length) : 0;

    const paymentMap = {};
    const sourceMap = {};
    const orderTypeMap = {};
    const itemMap = {};
    const dailyMap = {};

    for (const o of completed) {
      const pm = o.paymentMode || 'Cash';
      paymentMap[pm] = r2((paymentMap[pm] || 0) + (o.grandTotal || 0));

      const src = o.source || 'POS';
      sourceMap[src] = r2((sourceMap[src] || 0) + (o.grandTotal || 0));

      const ot = o.orderType || 'Dine In';
      orderTypeMap[ot] = r2((orderTypeMap[ot] || 0) + (o.grandTotal || 0));

      const dKey = localDate(new Date(o.createdAt));
      if (!dailyMap[dKey]) dailyMap[dKey] = { date: dKey, revenue: 0, orders: 0, tax: 0 };
      dailyMap[dKey].revenue = r2(dailyMap[dKey].revenue + (o.grandTotal || 0));
      dailyMap[dKey].orders += 1;
      dailyMap[dKey].tax = r2(dailyMap[dKey].tax + (o.cgst || 0) + (o.sgst || 0));

      for (const item of o.items || []) {
        if (item.status === 'cancelled') continue;
        const k = item.name;
        if (!itemMap[k]) itemMap[k] = { name: k, category: item.category || 'Other', qty: 0, revenue: 0 };
        itemMap[k].qty += item.quantity || 0;
        itemMap[k].revenue = r2(itemMap[k].revenue + (item.lineTotal || (item.unitPrice || 0) * (item.quantity || 0)));
      }
    }

    const totalExpenses = r2(expenses.reduce((s, e) => s + (e.amount || 0), 0));
    const totalPurchases = r2(purchases.reduce((s, p) => s + (p.totalAmount || 0), 0));

    return res.json({
      range: { fromDate, toDate },
      summary: {
        totalRevenue,
        totalSubtotal,
        totalDiscount,
        totalCgst,
        totalSgst,
        totalTax,
        totalOrders: orders.length,
        completedOrders: completed.length,
        activeOrders: active.length,
        cancelledOrders: cancelled.length,
        avgOrderValue,
        totalExpenses,
        totalPurchases,
        netEstimate: r2(totalRevenue - totalTax - totalExpenses),
      },
      paymentBreakdown: Object.entries(paymentMap).map(([method, amount]) => ({ method, amount })),
      sourceBreakdown: Object.entries(sourceMap).map(([source, amount]) => ({ source, amount })),
      orderTypeBreakdown: Object.entries(orderTypeMap).map(([type, amount]) => ({ type, amount })),
      topItems: Object.values(itemMap).sort((a, b) => b.revenue - a.revenue).slice(0, 15),
      dailyTrend: Object.values(dailyMap).sort((a, b) => a.date.localeCompare(b.date)),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/reports/gst?from=&to=
router.get('/gst', requireAuth, requireRoles(...REPORT_ROLES), async (req, res, next) => {
  try {
    const { start, end, fromDate, toDate } = parseRange(req.query);
    const orders = await Order.find({
      restaurantId: req.restaurantId,
      status: 'completed',
      createdAt: { $gte: start, $lte: end },
    }).sort({ createdAt: -1 });

    const rows = orders.map((o) => ({
      billNo: o.billNo || o.kotNo,
      date: localDate(new Date(o.createdAt)),
      orderType: o.orderType,
      customerName: o.customerName,
      taxableAmount: r2((o.subtotal || 0) - (o.discount || 0)),
      cgstRate: o.cgstRate,
      cgst: r2(o.cgst || 0),
      sgstRate: o.sgstRate,
      sgst: r2(o.sgst || 0),
      grandTotal: r2(o.grandTotal || 0),
      paymentMode: o.paymentMode,
    }));

    return res.json({
      range: { fromDate, toDate },
      totals: {
        taxableAmount: r2(rows.reduce((s, r) => s + r.taxableAmount, 0)),
        cgst: r2(rows.reduce((s, r) => s + r.cgst, 0)),
        sgst: r2(rows.reduce((s, r) => s + r.sgst, 0)),
        totalGst: r2(rows.reduce((s, r) => s + r.cgst + r.sgst, 0)),
        grandTotal: r2(rows.reduce((s, r) => s + r.grandTotal, 0)),
      },
      invoices: rows,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/reports/day-end?date=YYYY-MM-DD
router.get('/day-end', requireAuth, requireRoles(...REPORT_ROLES), async (req, res, next) => {
  try {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.date || '')) ? String(req.query.date) : localDate();
    const start = new Date(`${date}T00:00:00`);
    const end = new Date(`${date}T23:59:59.999`);

    const [orders, expenses, cashEntries, closed] = await Promise.all([
      Order.find({ restaurantId: req.restaurantId, createdAt: { $gte: start, $lte: end } }),
      Expense.find({ restaurantId: req.restaurantId, date }),
      CashFlow.find({ createdAt: { $gte: start, $lte: end } }),
      DayClosing.findOne({ restaurantId: req.restaurantId, date }),
    ]);

    const completed = orders.filter((o) => o.status === 'completed');
    const cancelled = orders.filter((o) => ['cancelled', 'rejected'].includes(o.status));
    const sumBy = (arr, fn) => r2(arr.reduce((s, x) => s + (fn(x) || 0), 0));

    const cashIn = sumBy(completed.filter((o) => o.paymentMode === 'Cash'), (o) => o.paidAmount || o.grandTotal);
    const cashExpenses = sumBy(expenses.filter((e) => e.paymentMode === 'Cash'), (e) => e.amount);
    const cashOutVouchers = sumBy(cashEntries.filter((c) => c.flowDirection === 'out'), (c) => c.amount);

    return res.json({
      date,
      isClosed: Boolean(closed),
      closingRecord: closed || null,
      live: {
        totalOrders: orders.length,
        completedOrders: completed.length,
        cancelledOrders: cancelled.length,
        grossSales: sumBy(completed, (o) => o.subtotal),
        discounts: sumBy(completed, (o) => o.discount),
        cgst: sumBy(completed, (o) => o.cgst),
        sgst: sumBy(completed, (o) => o.sgst),
        netRevenue: sumBy(completed, (o) => o.grandTotal),
        upiTotal: sumBy(completed.filter((o) => ['UPI', 'Online Paid'].includes(o.paymentMode)), (o) => o.paidAmount || o.grandTotal),
        cardTotal: sumBy(completed.filter((o) => o.paymentMode === 'Card'), (o) => o.paidAmount || o.grandTotal),
        dueTotal: sumBy(completed, (o) => o.dueAmount),
        expectedCash: r2(cashIn - cashExpenses - cashOutVouchers),
        totalExpenses: sumBy(expenses, (e) => e.amount),
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/reports/day-end/close
router.post('/day-end/close', requireAuth, requireRoles('owner', 'admin', 'manager', 'store-manager', 'cashier'), async (req, res, next) => {
  try {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(req.body.date || '')) ? String(req.body.date) : localDate();
    const start = new Date(`${date}T00:00:00`);
    const end = new Date(`${date}T23:59:59.999`);
    const countedCash = Number(req.body.countedCash);
    if (!Number.isFinite(countedCash) || countedCash < 0) {
      return res.status(400).json({ error: 'Valid countedCash amount is required.' });
    }

    const [orders, expenses] = await Promise.all([
      Order.find({ restaurantId: req.restaurantId, createdAt: { $gte: start, $lte: end } }),
      Expense.find({ restaurantId: req.restaurantId, date }),
    ]);
    const completed = orders.filter((o) => o.status === 'completed');
    const cancelled = orders.filter((o) => ['cancelled', 'rejected'].includes(o.status));
    const sumBy = (arr, fn) => r2(arr.reduce((s, x) => s + (fn(x) || 0), 0));
    const cashIn = sumBy(completed.filter((o) => o.paymentMode === 'Cash'), (o) => o.paidAmount || o.grandTotal);
    const cashExpenses = sumBy(expenses.filter((e) => e.paymentMode === 'Cash'), (e) => e.amount);
    const expectedCash = r2(cashIn - cashExpenses);

    const record = await DayClosing.findOneAndUpdate(
      { restaurantId: req.restaurantId, date },
      {
        totalOrders: orders.length,
        completedOrders: completed.length,
        cancelledOrders: cancelled.length,
        grossSales: sumBy(completed, (o) => o.subtotal),
        discounts: sumBy(completed, (o) => o.discount),
        cgst: sumBy(completed, (o) => o.cgst),
        sgst: sumBy(completed, (o) => o.sgst),
        netRevenue: sumBy(completed, (o) => o.grandTotal),
        expectedCash,
        countedCash: r2(countedCash),
        cashDifference: r2(countedCash - expectedCash),
        upiTotal: sumBy(completed.filter((o) => ['UPI', 'Online Paid'].includes(o.paymentMode)), (o) => o.paidAmount || o.grandTotal),
        cardTotal: sumBy(completed.filter((o) => o.paymentMode === 'Card'), (o) => o.paidAmount || o.grandTotal),
        dueTotal: sumBy(completed, (o) => o.dueAmount),
        totalExpenses: sumBy(expenses, (e) => e.amount),
        notes: String(req.body.notes || '').slice(0, 300),
        closedBy: req.user.displayName || req.user.username,
        closedAt: new Date(),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await logAudit(req, 'dayend.close', 'DayClosing', record._id, { date, expectedCash, countedCash });
    return res.json({ closing: record });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

const express = require('express');
const Order = require('../models/Order');
const Table = require('../models/Table');
const Settings = require('../models/Settings');
const MenuItem = require('../models/MenuItem');
const { CashFlow, Alert } = require('../models/Operations');
const { requireAuth } = require('../middleware/auth');
const { getOrCreateSettings } = require('./settings');
const { calculateOrderTotals, allocateKotNumber, allocateBillNumber } = require('../services/billingService');
const {
  buildKotEscPos,
  buildBillEscPos,
  resolvePrinter,
  dispatchPrintJob,
} = require('../services/escposPrinterService');
const { emitEvent } = require('../services/socketService');
const { logAudit } = require('../utils/audit');

const tableService = require('../services/tableService');
const { withLock } = require('../utils/lock');

const router = express.Router();
const isTableOrder = (o) => o.orderType === 'Dine In' && o.tableId && !['completed', 'cancelled', 'rejected'].includes(o.status);
const CASHIERS = ['owner', 'admin', 'manager', 'store-manager', 'cashier'];

// GET /api/orders
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const filter = { restaurantId: req.restaurantId };
    if (req.query.status && req.query.status !== 'all') filter.status = req.query.status;
    if (req.query.orderType && req.query.orderType !== 'all') filter.orderType = req.query.orderType;
    if (req.query.tableId) filter.tableId = req.query.tableId.toUpperCase();
    if (req.query.paymentStatus && req.query.paymentStatus !== 'all') {
      filter.paymentStatus = req.query.paymentStatus;
    }
    const limit = Math.min(200, Number(req.query.limit) || 100);
    const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(limit);
    return res.json({ orders });
  } catch (err) {
    return next(err);
  }
});

// POST /api/orders (Captain / POS creates new KOT / order)
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const {
      orderType = 'Dine In',
      source = req.user.role === 'captain' ? 'Captain' : 'POS',
      tableId = '',
      tableLabel = '',
      floorZone = '',
      customerName = 'Walk-in Guest',
      customerPhone = '',
      customerLocation = '',
      guests = 1,
      items = [],
      notes = '',
      discount = 0,
      discountCode = '',
      status = 'new',
      holdReason = '',
      autoPrintKot = true,
      idempotencyKey,
      priority = 'normal',
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'At least one order item is required.' });
    }

    if (idempotencyKey) {
      const existing = await Order.findOne({ idempotencyKey: String(idempotencyKey).slice(0, 120) });
      if (existing) {
        return res.status(200).json({ order: existing, table: null, printJob: null, duplicate: true });
      }
    }

    const settings = await getOrCreateSettings();
    const canDiscount = CASHIERS.includes(req.user.role);
    const normalizedItems = [];
    for (const item of items) {
      let dbItem = null;
      if (item.menuItemId) dbItem = await MenuItem.findById(item.menuItemId).catch(() => null);
      if (!dbItem && item.name) dbItem = await MenuItem.findOne({ name: item.name });
      const portion = item.portion || null;
      const custom = item.selectedVariation || item.selectedAddons?.length || item.customization;
      let unitPrice = Number(item.unitPrice ?? item.price ?? 0);
      if (dbItem && !custom) {
        unitPrice = portion === 'Half' && dbItem.halfPrice ? dbItem.halfPrice : dbItem.price;
      }
      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        return res.status(400).json({ error: `Invalid price for item: ${item.name || 'unnamed'}` });
      }
      const quantity = Math.min(200, Math.max(1, Math.floor(Number(item.quantity ?? item.qty ?? 1))));
      normalizedItems.push({
        menuItemId: dbItem?._id || undefined,
        name: dbItem?.name || String(item.name || '').trim(),
        marathiName: dbItem?.marathiName || item.marathiName || '',
        category: dbItem?.category || item.category || 'Main Course',
        portion,
        unitPrice,
        quantity,
        lineTotal: unitPrice * quantity,
        notes: String(item.notes || '').slice(0, 200),
        isVeg: dbItem ? dbItem.veg : item.isVeg !== false,
        selectedVariation: item.selectedVariation || '',
        selectedAddons: Array.isArray(item.selectedAddons) ? item.selectedAddons : [],
      });
    }

    const totals = calculateOrderTotals(normalizedItems, {
      cgstRate: settings.cgstRate,
      sgstRate: settings.sgstRate,
      serviceChargeRate: settings.serviceChargeRate,
      discount: canDiscount ? Math.max(0, Number(discount) || 0) : 0,
    });

    const kotNo = await allocateKotNumber(Settings);
    const cleanTableId = tableId ? String(tableId).trim().toUpperCase() : '';

    const order = await Order.create({
      restaurantId: req.restaurantId,
      idempotencyKey: idempotencyKey ? String(idempotencyKey).slice(0, 120) : undefined,
      kotNo,
      orderType,
      source,
      tableId: cleanTableId,
      tableLabel: tableLabel || cleanTableId || `${orderType} · ${customerName}`,
      floorZone,
      serverName: req.body.serverName || req.user.displayName || '',
      customerName,
      customerPhone,
      customerLocation,
      guests: Number(guests) || 1,
      items: normalizedItems,
      ...totals,
      discountCode,
      notes,
      status,
      priority: priority === 'urgent' ? 'urgent' : 'normal',
      holdReason,
    });

    // Update table state for dine-in orders
    let updatedTable = null;
    if (orderType === 'Dine In' && cleanTableId && status !== 'hold') {
      const table = await Table.findOne({ tableId: cleanTableId });
      if (table) {
        const merged = [
          ...(table.items || []),
          ...normalizedItems.map((l) => ({
            menuItemId: l.menuItemId,
            name: l.name,
            marathiName: l.marathiName,
            price: l.unitPrice,
            quantity: l.quantity,
            portion: l.portion,
            category: l.category,
            notes: l.notes,
            isVeg: l.isVeg,
            kotNo,
            timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
          })),
        ];
        const tTotals = calculateOrderTotals(merged, {
          cgstRate: settings.cgstRate,
          sgstRate: settings.sgstRate,
          serviceChargeRate: settings.serviceChargeRate,
        });
        table.items = merged;
        table.amount = tTotals.grandTotal;
        table.status = 'kot';
        table.kotNo = kotNo;
        table.guests = table.guests || Number(guests) || 2;
        table.serverName = table.serverName || order.serverName;
        table.seatedAt = table.seatedAt || new Date();
        table.activeOrderId = order._id;
        await table.save();
        updatedTable = table;
      }
    }

    let printJob = null;
    if (autoPrintKot && status !== 'hold') {
      const printer = resolvePrinter(settings, 'kitchen');
      if (printer.autoPrint !== false) {
        const payload = buildKotEscPos(order, settings, printer);
        printJob = await dispatchPrintJob({
          jobType: 'kot',
          printer,
          settings,
          payload,
          referenceNo: kotNo,
          tableId: cleanTableId,
          orderId: order._id,
        });
        order.kotPrintedCount += 1;
        await order.save();
      }
    }

    await logAudit(req, 'order.create', 'Order', order._id, { kotNo, tableId: cleanTableId, source, grandTotal: order.grandTotal });
    emitEvent('order:new', { order, table: updatedTable });
    if (updatedTable) emitEvent('table:updated', { action: 'order-created', table: updatedTable });

    return res.status(201).json({
      order,
      table: updatedTable,
      printJob: printJob
        ? { id: printJob._id, status: printJob.status, previewText: printJob.previewText }
        : null,
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/orders/:id/status
router.patch('/:id/status', requireAuth, async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ['new', 'accepted', 'preparing', 'ready', 'billing', 'served', 'completed', 'cancelled', 'rejected', 'hold'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ error: `Invalid order status: ${status}` });
    }
    if (['completed', 'cancelled', 'rejected'].includes(status) && !CASHIERS.includes(req.user.role) && req.user.role !== 'kitchen') {
      return res.status(403).json({ error: 'Only a cashier or manager can close or cancel an order.' });
    }
    if (['completed', 'cancelled'].includes(status) && !CASHIERS.includes(req.user.role)) {
      return res.status(403).json({ error: 'Only a cashier or manager can close or cancel an order.' });
    }
    const existing = await Order.findOne({ _id: req.params.id, restaurantId: req.restaurantId });
    if (!existing) return res.status(404).json({ error: 'Order not found.' });
    if (['completed', 'cancelled', 'rejected'].includes(existing.status) && existing.status !== status) {
      return res.status(409).json({ error: `Cannot change status of a ${existing.status} order.` });
    }
    existing.status = status;
    const now = new Date();
    if (status === 'accepted') existing.acceptedAt = existing.acceptedAt || now;
    if (status === 'preparing') existing.preparingAt = existing.preparingAt || now;
    if (status === 'ready') existing.readyAt = now;
    if (status === 'served') existing.servedAt = now;
    if (req.body.reason && ['cancelled', 'rejected'].includes(status)) {
      existing.rejectedReason = String(req.body.reason).slice(0, 240);
    }
    await existing.save();
    const order = existing;

    if (status === 'ready') {
      await Alert.create({
        title: `Order Ready · ${order.kotNo}`,
        description: `${order.tableLabel || order.tableId} is ready at kitchen pickup.`,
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
    }

    await logAudit(req, `order.${status}`, 'Order', order._id, { kotNo: order.kotNo, reason: req.body.reason });
    emitEvent('order:updated', { order });
    return res.json({ order });
  } catch (err) {
    return next(err);
  }
});

// POST /api/orders/:id/bill (Generate bill number & mark table printed, optionally send to 80mm billing printer)
router.post('/:id/bill', requireAuth, async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found.' });

    if (isTableOrder(order) && req.body.print !== false) {
      if (req.body.discount !== undefined && CASHIERS.includes(req.user.role)) {
        await Table.updateOne({ tableId: order.tableId }, { discount: Math.max(0, Number(req.body.discount) || 0) });
      }
      const { job } = await withLock(`table:${order.tableId}`, () => tableService.printTable(order.tableId, req.body));
      const fresh = await Order.findById(order._id);
      emitEvent('order:updated', { order: fresh });
      return res.json({ order: fresh, printJob: { id: job._id, status: job.status, previewText: job.previewText } });
    }

    const settings = await getOrCreateSettings();
    if (!order.billNo) {
      order.billNo = await allocateBillNumber(Settings);
    }
    const discount = req.body.discount !== undefined && CASHIERS.includes(req.user.role)
      ? Math.max(0, Number(req.body.discount) || 0)
      : order.discount;
    const totals = calculateOrderTotals(order.items, {
      cgstRate: settings.cgstRate,
      sgstRate: settings.sgstRate,
      serviceChargeRate: settings.serviceChargeRate,
      discount,
    });
    Object.assign(order, totals);
    order.status = 'billing';

    let printJob = null;
    if (req.body.print !== false) {
      const printer = resolvePrinter(settings, 'billing', req.body.printerId);
      const payload = buildBillEscPos(order, settings, printer);
      printJob = await dispatchPrintJob({
        jobType: 'bill',
        printer,
        settings,
        payload,
        referenceNo: order.billNo,
        tableId: order.tableId,
        orderId: order._id,
      });
      order.billPrintedCount += 1;
    }

    await order.save();

    if (order.tableId) {
      const table = await Table.findOneAndUpdate(
        { tableId: order.tableId },
        { status: 'printed', billNo: order.billNo, amount: order.grandTotal },
        { new: true }
      );
      if (table) emitEvent('table:updated', { action: 'bill-printed', table });
    }

    emitEvent('order:updated', { order });
    return res.json({
      order,
      printJob: printJob
        ? { id: printJob._id, status: printJob.status, previewText: printJob.previewText }
        : null,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/orders/:id/settle (Mark paid / due / partial + log CashFlow + optionally clear table)
router.post('/:id/settle', requireAuth, async (req, res, next) => {
  try {
    if (!CASHIERS.includes(req.user.role)) {
      return res.status(403).json({ error: 'Only a cashier or manager can settle bills.' });
    }
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (order.status === 'completed') return res.status(409).json({ error: 'This order is already settled.' });
    if (isTableOrder(order)) {
      const mode = req.body.paymentMode || 'Cash';
      const paymentType = { 'Credit / Due': 'Due', Mixed: 'Part', 'Online Paid': 'Other' }[mode] || mode;
      await withLock(`table:${order.tableId}`, () =>
        tableService.settleTable(order.tableId, { ...req.body, paymentType }, req.user)
      );
      return res.json({ order: await Order.findById(order._id), printJob: null });
    }

    const settings = await getOrCreateSettings();
    if (!order.billNo) order.billNo = await allocateBillNumber(Settings);

    const paymentMode = req.body.paymentMode || 'Cash';
    const paidAmount =
      req.body.paidAmount !== undefined ? Number(req.body.paidAmount) : order.grandTotal;
    const dueAmount = Math.max(0, order.grandTotal - paidAmount);

    order.paymentMode = paymentMode;
    order.paidAmount = paidAmount;
    order.dueAmount = dueAmount;
    order.paymentStatus = dueAmount === 0 ? 'Paid' : paidAmount > 0 ? 'Partial' : 'Due';
    order.status = 'completed';
    order.settledAt = new Date();
    await order.save();

    if (paidAmount > 0) {
      await CashFlow.create({
        voucherNo: order.billNo,
        category: order.orderType,
        flowDirection: 'in',
        channel: order.orderType,
        paymentMode: paymentMode === 'Credit / Due' ? 'Cash' : paymentMode,
        referenceNo: order.kotNo,
        customerOrParty: order.customerName || 'Walk-in Guest',
        note: `Settlement for ${order.tableLabel || order.tableId || order.billNo}`,
        handledBy: req.user.displayName || req.user.username,
        amount: paidAmount,
      });
    }

    if (order.tableId) {
      const clearNow = req.body.clearTable !== false;
      const update = clearNow
        ? {
            status: 'blank',
            guests: 0,
            serverName: '',
            billNo: '',
            kotNo: '',
            seatedAt: null,
            amount: 0,
            items: [],
            activeOrderId: null,
          }
        : { status: 'paid', billNo: order.billNo, paymentMode };
      const table = await Table.findOneAndUpdate({ tableId: order.tableId }, update, { new: true });
      if (table) emitEvent('table:updated', { action: 'settled', table });
    }

    let printJob = null;
    if (req.body.printBill) {
      const printer = resolvePrinter(settings, 'billing', req.body.printerId);
      const payload = buildBillEscPos(order, settings, printer);
      printJob = await dispatchPrintJob({
        jobType: 'bill',
        printer,
        settings,
        payload,
        referenceNo: order.billNo,
        tableId: order.tableId,
        orderId: order._id,
      });
    }

    emitEvent('order:settled', { order });
    return res.json({ order, printJob });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

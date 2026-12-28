const express = require('express');
const crypto = require('crypto');
const { InventoryItem, Alert } = require('../models/Operations');
const { Supplier, PurchaseOrder, Expense, StockMovement } = require('../models/InventoryExtended');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { emitEvent } = require('../services/socketService');
const { localDate } = require('../services/bookingRules');
const { logAudit } = require('../utils/audit');

const router = express.Router();
const INV_MANAGERS = ['owner', 'admin', 'manager', 'store-manager'];

// ---- INVENTORY ITEMS ----
router.get('/items', requireAuth, async (req, res, next) => {
  try {
    const items = await InventoryItem.find().sort({ name: 1 });
    return res.json({ items });
  } catch (err) {
    return next(err);
  }
});

router.post('/items', requireAuth, requireRoles(...INV_MANAGERS), async (req, res, next) => {
  try {
    const { sku, name, category, availableQty, minStockLevel, unit, unitCost, supplier } = req.body;
    if (!sku || !name) return res.status(400).json({ error: 'sku and name are required.' });
    const item = await InventoryItem.create({
      sku: String(sku).trim().toUpperCase(),
      name: String(name).trim(),
      category: String(category || 'Ingredients').trim(),
      availableQty: Math.max(0, Number(availableQty) || 0),
      minStockLevel: Math.max(0, Number(minStockLevel) || 0),
      unit: String(unit || 'kg').trim(),
      unitCost: Math.max(0, Number(unitCost) || 0),
      supplier: String(supplier || '').trim(),
    });
    await logAudit(req, 'inventory.create', 'InventoryItem', item._id, { sku: item.sku, name: item.name });
    emitEvent('inventory:updated', { action: 'created', item });
    return res.status(201).json({ item });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'Inventory SKU already exists.' });
    return next(err);
  }
});

router.post('/items/:id/move', requireAuth, requireRoles(...INV_MANAGERS), async (req, res, next) => {
  try {
    const { type, quantity, reason = '', referenceNo = '' } = req.body;
    if (!['in', 'out', 'adjustment', 'wastage'].includes(type)) {
      return res.status(400).json({ error: 'type must be in, out, adjustment, or wastage.' });
    }
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      return res.status(400).json({ error: 'quantity must be a positive number.' });
    }
    const item = await InventoryItem.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Inventory item not found.' });

    const delta = type === 'in' ? qty : type === 'adjustment' ? qty - item.availableQty : -qty;
    item.availableQty = type === 'adjustment' ? qty : Math.max(0, Math.round((item.availableQty + delta) * 1000) / 1000);
    await item.save();

    const movement = await StockMovement.create({
      restaurantId: req.restaurantId,
      inventoryItemId: item._id,
      sku: item.sku,
      itemName: item.name,
      type,
      quantity: qty,
      unit: item.unit,
      reason: String(reason).slice(0, 200),
      referenceNo: String(referenceNo).slice(0, 60),
      recordedBy: req.user.displayName || req.user.username,
      balanceAfter: item.availableQty,
    });

    if (item.availableQty <= item.minStockLevel) {
      await Alert.create({
        title: `Low Stock · ${item.name}`,
        description: `Remaining: ${item.availableQty} ${item.unit} (min: ${item.minStockLevel} ${item.unit})`,
        category: 'Inventory',
        severity: 'warning',
        sourceLabel: 'Inventory',
      });
    }

    await logAudit(req, `inventory.${type}`, 'InventoryItem', item._id, { qty, balanceAfter: item.availableQty, reason });
    emitEvent('inventory:updated', { action: type, item, movement });
    return res.json({ item, movement });
  } catch (err) {
    return next(err);
  }
});

router.get('/movements', requireAuth, async (req, res, next) => {
  try {
    const filter = { restaurantId: req.restaurantId };
    if (req.query.type) filter.type = String(req.query.type);
    const movements = await StockMovement.find(filter).sort({ createdAt: -1 }).limit(150);
    return res.json({ movements });
  } catch (err) {
    return next(err);
  }
});

// ---- SUPPLIERS ----
router.get('/suppliers', requireAuth, async (req, res, next) => {
  try {
    const suppliers = await Supplier.find({ restaurantId: req.restaurantId }).sort({ name: 1 });
    return res.json({ suppliers });
  } catch (err) {
    return next(err);
  }
});

router.post('/suppliers', requireAuth, requireRoles(...INV_MANAGERS), async (req, res, next) => {
  try {
    const { name, contactPerson, phone, email, gstin, address, category, notes } = req.body;
    if (!name) return res.status(400).json({ error: 'Supplier name is required.' });
    const supplier = await Supplier.create({
      restaurantId: req.restaurantId,
      name: String(name).trim(),
      contactPerson: String(contactPerson || '').trim(),
      phone: String(phone || '').trim(),
      email: String(email || '').trim(),
      gstin: String(gstin || '').trim(),
      address: String(address || '').trim(),
      category: String(category || 'General').trim(),
      notes: String(notes || '').slice(0, 300),
    });
    await logAudit(req, 'supplier.create', 'Supplier', supplier._id, { name: supplier.name });
    return res.status(201).json({ supplier });
  } catch (err) {
    return next(err);
  }
});

// ---- PURCHASE ORDERS ----
router.get('/purchases', requireAuth, async (req, res, next) => {
  try {
    const purchases = await PurchaseOrder.find({ restaurantId: req.restaurantId }).sort({ createdAt: -1 }).limit(100);
    return res.json({ purchases });
  } catch (err) {
    return next(err);
  }
});

router.post('/purchases', requireAuth, requireRoles(...INV_MANAGERS), async (req, res, next) => {
  try {
    const { supplierId, supplierName, items = [], paymentStatus = 'unpaid', notes = '' } = req.body;
    if (!supplierName || !Array.isArray(items) || !items.length) {
      return res.status(400).json({ error: 'supplierName and at least one item are required.' });
    }
    const normalized = items.map((i) => {
      const quantity = Math.max(0.01, Number(i.quantity) || 0);
      const unitCost = Math.max(0, Number(i.unitCost) || 0);
      return {
        inventoryItemId: i.inventoryItemId || null,
        sku: String(i.sku || '').trim(),
        name: String(i.name || '').trim(),
        quantity,
        unit: String(i.unit || 'kg').trim(),
        unitCost,
        lineTotal: Math.round(quantity * unitCost * 100) / 100,
      };
    });
    const totalAmount = Math.round(normalized.reduce((s, i) => s + i.lineTotal, 0) * 100) / 100;
    const poNumber = `PO-${localDate().replace(/-/g, '')}-${crypto.randomInt(100, 999)}`;
    const purchase = await PurchaseOrder.create({
      restaurantId: req.restaurantId,
      poNumber,
      supplierId: supplierId || null,
      supplierName: String(supplierName).trim(),
      items: normalized,
      totalAmount,
      paymentStatus,
      notes: String(notes).slice(0, 300),
      createdBy: req.user.displayName || req.user.username,
    });
    await logAudit(req, 'purchase.create', 'PurchaseOrder', purchase._id, { poNumber, totalAmount });
    return res.status(201).json({ purchase });
  } catch (err) {
    return next(err);
  }
});

router.post('/purchases/:id/receive', requireAuth, requireRoles(...INV_MANAGERS), async (req, res, next) => {
  try {
    const po = await PurchaseOrder.findOne({ _id: req.params.id, restaurantId: req.restaurantId });
    if (!po) return res.status(404).json({ error: 'Purchase order not found.' });
    if (po.status === 'received') return res.status(409).json({ error: 'Purchase order already received.' });

    for (const line of po.items) {
      let item = line.inventoryItemId ? await InventoryItem.findById(line.inventoryItemId) : null;
      if (!item && line.sku) item = await InventoryItem.findOne({ sku: line.sku.toUpperCase() });
      if (item) {
        item.availableQty = Math.round((item.availableQty + line.quantity) * 1000) / 1000;
        item.unitCost = line.unitCost || item.unitCost;
        await item.save();
        await StockMovement.create({
          restaurantId: req.restaurantId,
          inventoryItemId: item._id,
          sku: item.sku,
          itemName: item.name,
          type: 'purchase',
          quantity: line.quantity,
          unit: item.unit,
          reason: `Received ${po.poNumber} from ${po.supplierName}`,
          referenceNo: po.poNumber,
          recordedBy: req.user.displayName || req.user.username,
          balanceAfter: item.availableQty,
        });
      }
    }

    po.status = 'received';
    po.receivedAt = new Date();
    await po.save();
    await logAudit(req, 'purchase.receive', 'PurchaseOrder', po._id, { poNumber: po.poNumber });
    emitEvent('inventory:updated', { action: 'purchase-received', poNumber: po.poNumber });
    return res.json({ purchase: po });
  } catch (err) {
    return next(err);
  }
});

// ---- EXPENSES ----
router.get('/expenses', requireAuth, async (req, res, next) => {
  try {
    const filter = { restaurantId: req.restaurantId };
    if (req.query.from && req.query.to) {
      filter.date = { $gte: String(req.query.from), $lte: String(req.query.to) };
    }
    const expenses = await Expense.find(filter).sort({ date: -1, createdAt: -1 }).limit(150);
    return res.json({ expenses });
  } catch (err) {
    return next(err);
  }
});

router.post('/expenses', requireAuth, requireRoles(...INV_MANAGERS, 'cashier'), async (req, res, next) => {
  try {
    const { title, category, amount, paymentMode, date, vendor, notes } = req.body;
    const num = Number(amount);
    if (!title || !Number.isFinite(num) || num <= 0) {
      return res.status(400).json({ error: 'title and a positive amount are required.' });
    }
    const expense = await Expense.create({
      restaurantId: req.restaurantId,
      title: String(title).trim(),
      category: category || 'Other',
      amount: Math.round(num * 100) / 100,
      paymentMode: paymentMode || 'Cash',
      date: /^\d{4}-\d{2}-\d{2}$/.test(String(date || '')) ? String(date) : localDate(),
      vendor: String(vendor || '').trim(),
      notes: String(notes || '').slice(0, 300),
      recordedBy: req.user.displayName || req.user.username,
    });
    await logAudit(req, 'expense.create', 'Expense', expense._id, { title: expense.title, amount: expense.amount });
    return res.status(201).json({ expense });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

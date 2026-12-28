const express = require('express');
const rateLimit = require('express-rate-limit');
const Table = require('../models/Table');
const MenuItem = require('../models/MenuItem');
const Order = require('../models/Order');
const { WaiterCall, Alert } = require('../models/Operations');
const Settings = require('../models/Settings');
const { getOrCreateSettings } = require('./settings');
const { verifyGeofence } = require('../services/geofenceService');
const { verifyTableToken } = require('../services/qrService');
const { calculateOrderTotals, allocateKotNumber } = require('../services/billingService');
const { buildKotEscPos, resolvePrinter, dispatchPrintJob } = require('../services/escposPrinterService');
const { emitEvent } = require('../services/socketService');

const { withLock } = require('../utils/lock');

const router = express.Router();

const qrLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a moment and try again.' },
});

// GET /api/qr/context?table=T01&token=...
router.get('/context', qrLimiter, async (req, res, next) => {
  try {
    const tableId = String(req.query.table || '').trim().toUpperCase();
    const token = String(req.query.token || '').trim();
    const settings = await getOrCreateSettings();

    if (!tableId) {
      return res.status(400).json({ error: 'Table identifier is required.' });
    }
    const table = await Table.findOne({ tableId });
    if (!table) {
      return res.status(404).json({ error: `Table ${tableId} was not found.` });
    }
    if (!table.qrActive) {
      return res.status(403).json({ error: `QR ordering is temporarily disabled for Table ${tableId}.` });
    }

    const tokenCheck = token ? verifyTableToken(tableId, token) : { valid: false, reason: 'NO_TOKEN' };
    return res.json({
      table: {
        tableId: table.tableId,
        zone: table.zone,
        floor: table.floor,
        seats: table.seats,
      },
      tokenValid: tokenCheck.valid,
      tokenReason: tokenCheck.reason || null,
      restaurant: {
        name: settings.restaurantName,
        englishName: settings.restaurantEnglishName,
        address: settings.address,
        phone: settings.phone,
        cgstRate: settings.cgstRate,
        sgstRate: settings.sgstRate,
      },
      geofence: {
        enabled: settings.geofence.enabled,
        radiusMeters: settings.geofence.radiusMeters,
        lat: settings.geofence.lat,
        lng: settings.geofence.lng,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/qr/verify-location (Checks 300m Haversine geofence)
router.post('/verify-location', qrLimiter, async (req, res, next) => {
  try {
    const { lat, lng, accuracyMeters, tableId, token } = req.body;
    const settings = await getOrCreateSettings();

    if (!tableId || !token) {
      return res.status(403).json({ allowed: false, message: 'Please scan the QR code on your table.' });
    } else {
      const check = verifyTableToken(tableId, token);
      if (!check.valid) {
        return res.status(403).json({
          allowed: false,
          reason: check.reason,
          message: 'Invalid or tampered table QR token. Please re-scan the QR code on your table.',
        });
      }
    }

    const result = verifyGeofence(lat, lng, settings.geofence, accuracyMeters);
    return res.status(result.allowed ? 200 : 403).json(result);
  } catch (err) {
    return res.status(400).json({ allowed: false, error: err.message });
  }
});

// POST /api/qr/order (Places a real dine-in order with strict 300m server-side geofencing!)
router.post('/order', qrLimiter, async (req, res, next) => {
  try {
    const tableId = String(req.body.tableId || '').trim().toUpperCase();
    const { token, items, notes, customerName, customerPhone, location, idempotencyKey } = req.body;

    if (!tableId || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'tableId and at least one menu item are required.' });
    }

    if (idempotencyKey) {
      const existing = await Order.findOne({ idempotencyKey: String(idempotencyKey).slice(0, 120) });
      if (existing) {
        return res.status(200).json({
          order: existing,
          kotNo: existing.kotNo,
          duplicate: true,
          message: `Order ${existing.kotNo} was already submitted.`,
        });
      }
    }

    return await withLock(`table:${tableId}`, async () => {
    const table = await Table.findOne({ tableId });
    if (!table) return res.status(404).json({ error: `Table ${tableId} not found.` });
    if (!table.qrActive) {
      return res.status(403).json({ error: `QR ordering is disabled for Table ${tableId}.` });
    }

    const settings = await getOrCreateSettings();

    // 1. A valid signed QR table token is mandatory
    const tokenCheck = verifyTableToken(tableId, token);
    if (!tokenCheck.valid) {
      return res.status(403).json({
        error: 'Invalid QR code. Please scan the QR standee on your table.',
        code: tokenCheck.reason,
      });
    }

    // 2. Enforce geofencing server-side!
    const geo = verifyGeofence(
      location?.lat,
      location?.lng,
      settings.geofence,
      location?.accuracyMeters
    );
    if (!geo.allowed) {
      return res.status(403).json({
        error: geo.message,
        code: geo.reason,
        geofence: geo,
      });
    }

    // 3. Re-price every item from MongoDB (never trust client prices!)
    const pricedItems = [];
    for (const reqLine of items) {
      let dbItem = null;
      if (reqLine.menuItemId) {
        dbItem = await MenuItem.findById(reqLine.menuItemId).catch(() => null);
      }
      if (!dbItem && reqLine.name) {
        dbItem = await MenuItem.findOne({ name: reqLine.name });
      }
      if (!dbItem) {
        return res.status(400).json({ error: `Menu item not found: ${reqLine.name || reqLine.menuItemId}` });
      }
      if (!dbItem.available) {
        return res.status(409).json({ error: `"${dbItem.name}" is currently sold out.` });
      }
      const qty = Math.min(20, Math.max(1, Math.floor(Number(reqLine.quantity) || 1)));
      const portion = reqLine.portion === 'Half' ? 'Half' : 'Full';
      const unitPrice = portion === 'Half' && dbItem.halfPrice ? dbItem.halfPrice : dbItem.price;
      pricedItems.push({
        menuItemId: dbItem._id,
        name: dbItem.name,
        marathiName: dbItem.marathiName || '',
        category: dbItem.category,
        portion,
        unitPrice,
        quantity: qty,
        lineTotal: unitPrice * qty,
        notes: String(reqLine.notes || '').slice(0, 200),
        isVeg: dbItem.veg,
      });
    }

    const totals = calculateOrderTotals(pricedItems, {
      cgstRate: settings.cgstRate,
      sgstRate: settings.sgstRate,
      serviceChargeRate: settings.serviceChargeRate,
    });

    const kotNo = await allocateKotNumber(Settings);
    const order = await Order.create({
      idempotencyKey: idempotencyKey ? String(idempotencyKey).slice(0, 120) : undefined,
      kotNo,
      orderType: 'Dine In',
      source: 'QR',
      tableId: table.tableId,
      tableLabel: table.tableId,
      floorZone: table.floor || table.zone,
      serverName: table.serverName || 'QR Self-Order',
      customerName: customerName ? String(customerName).slice(0, 80) : 'QR Guest',
      customerPhone: customerPhone ? String(customerPhone).slice(0, 20) : '',
      guests: table.guests || 2,
      items: pricedItems,
      ...totals,
      notes: String(notes || '').slice(0, 300),
      status: 'new',
      syncStatus: 'local-accepted',
      paymentStatus: 'Pending',
      paymentMode: 'Pending',
      geofence: {
        verified: true,
        distanceMeters: geo.distanceMeters,
        radiusMeters: geo.radiusMeters,
        lat: location?.lat ?? null,
        lng: location?.lng ?? null,
        accuracyMeters: location?.accuracyMeters ?? null,
        verifiedAt: new Date(),
      },
    });

    // Update live table state
    const existingItems = Array.isArray(table.items) ? table.items : [];
    const newTableItems = [
      ...existingItems,
      ...pricedItems.map((l) => ({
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
    const tableTotals = calculateOrderTotals(newTableItems, {
      cgstRate: settings.cgstRate,
      sgstRate: settings.sgstRate,
      serviceChargeRate: settings.serviceChargeRate,
    });
    table.items = newTableItems;
    table.amount = tableTotals.grandTotal;
    table.status = 'kot';
    table.kotNo = kotNo;
    table.seatedAt = table.seatedAt || new Date();
    table.activeOrderId = order._id;
    await table.save();

    // Auto-queue Kitchen KOT 80mm print job
    const kitchenPrinter = resolvePrinter(settings, 'kitchen');
    let printJob = null;
    if (kitchenPrinter.autoPrint !== false) {
      const kotPayload = buildKotEscPos(order, settings, kitchenPrinter);
      printJob = await dispatchPrintJob({
        jobType: 'kot',
        printer: kitchenPrinter,
        settings,
        payload: kotPayload,
        referenceNo: kotNo,
        tableId: table.tableId,
        orderId: order._id,
      });
      order.kotPrintedCount += 1;
      await order.save();
    }

    await Alert.create({
      title: `New QR Order · Table ${table.tableId}`,
      description: `${kotNo} · ${pricedItems.length} item(s) · ₹${totals.grandTotal} (${geo.distanceMeters}m away)`,
      category: 'Kitchen',
      severity: 'info',
      sourceLabel: 'QR Menu',
      tableId: table.tableId,
    });

    emitEvent('order:new', { order, table, printJob: printJob ? { id: printJob._id, status: printJob.status } : null });
    emitEvent('table:updated', { action: 'qr-order', table });

    return res.status(201).json({
      order,
      kotNo,
      geofence: geo,
      printJob: printJob
        ? { id: printJob._id, status: printJob.status, printerName: printJob.printerName }
        : null,
      message: `Order ${kotNo} sent to the kitchen for Table ${table.tableId}!`,
    });
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/qr/orders?table=T01&token=... (Customer live order tracking + GST bill preview!)
router.get('/orders', qrLimiter, async (req, res, next) => {
  try {
    const tableId = String(req.query.table || '').trim().toUpperCase();
    const token = String(req.query.token || '').trim();
    if (!tableId || !verifyTableToken(tableId, token).valid) {
      return res.status(403).json({ error: 'Valid table QR token is required to track orders.' });
    }
    const settings = await getOrCreateSettings();
    const orders = await Order.find({
      tableId,
      orderType: 'Dine In',
      status: { $nin: ['completed', 'cancelled'] },
    }).sort({ createdAt: -1 });

    const calls = await WaiterCall.find({ tableId, status: { $in: ['pending', 'acknowledged'] } }).sort({ createdAt: -1 }).limit(5);
    const allItems = orders.flatMap((o) => (o.items || []).filter((i) => i.status !== 'cancelled'));
    const billSummary = calculateOrderTotals(allItems, {
      cgstRate: settings.cgstRate,
      sgstRate: settings.sgstRate,
      serviceChargeRate: settings.serviceChargeRate,
    });

    return res.json({
      tableId,
      orders: orders.map((o) => ({
        _id: o._id,
        kotNo: o.kotNo,
        status: o.status,
        priority: o.priority,
        items: o.items,
        subtotal: o.subtotal,
        cgst: o.cgst,
        sgst: o.sgst,
        grandTotal: o.grandTotal,
        notes: o.notes,
        rejectedReason: o.rejectedReason,
        createdAt: o.createdAt,
        readyAt: o.readyAt,
        servedAt: o.servedAt,
      })),
      billSummary,
      activeCalls: calls.map((c) => ({ _id: c._id, requestType: c.requestType, label: c.label, status: c.status, createdAt: c.createdAt })),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/qr/call-waiter
router.post('/call-waiter', qrLimiter, async (req, res, next) => {
  try {
    const tableId = String(req.body.tableId || '').trim().toUpperCase();
    const { requestType, label, customNote, location, token } = req.body;
    if (!tableId) return res.status(400).json({ error: 'tableId is required.' });

    if (!verifyTableToken(tableId, token).valid) {
      return res.status(403).json({ error: 'Invalid QR code. Please scan the QR standee on your table.' });
    }
    const settings = await getOrCreateSettings();
    const geo = verifyGeofence(location?.lat, location?.lng, settings.geofence, location?.accuracyMeters);
    if (!geo.allowed) {
      return res.status(403).json({ error: geo.message, geofence: geo });
    }
    const distanceMeters = geo.distanceMeters;

    const call = await WaiterCall.create({
      tableId,
      requestType: requestType || 'assistance',
      label: label || 'Call Server',
      customNote: String(customNote || '').slice(0, 200),
      status: 'pending',
      geofenceDistanceMeters: distanceMeters,
    });

    await Alert.create({
      title: `Waiter Call · Table ${tableId}`,
      description: `${call.label}${call.customNote ? ` — ${call.customNote}` : ''}`,
      category: 'Table',
      severity: 'warning',
      sourceLabel: 'QR Menu',
      tableId,
    });

    emitEvent('waiter:call', call);
    return res.status(201).json({ call, message: `Server alerted for Table ${tableId}!` });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/qr/call-waiter/:id/cancel (Guest cancels their own call)
router.patch('/call-waiter/:id/cancel', qrLimiter, async (req, res, next) => {
  try {
    const tableId = String(req.body.tableId || '').trim().toUpperCase();
    const token = String(req.body.token || '').trim();
    if (!tableId || !verifyTableToken(tableId, token).valid) {
      return res.status(403).json({ error: 'Invalid QR token.' });
    }
    const call = await WaiterCall.findOneAndUpdate(
      { _id: req.params.id, tableId, status: { $in: ['pending', 'acknowledged'] } },
      { status: 'cancelled' },
      { new: true }
    );
    if (!call) return res.status(404).json({ error: 'Active call not found.' });
    emitEvent('waiter:updated', call);
    return res.json({ call });
  } catch (err) {
    return next(err);
  }
});

// POST /api/qr/request-bill (Guest requests bill directly from QR Menu)
router.post('/request-bill', qrLimiter, async (req, res, next) => {
  try {
    const tableId = String(req.body.tableId || '').trim().toUpperCase();
    const token = String(req.body.token || '').trim();
    if (!tableId || !verifyTableToken(tableId, token).valid) {
      return res.status(403).json({ error: 'Invalid QR code. Please scan your table standee.' });
    }
    const call = await WaiterCall.create({
      tableId,
      requestType: 'bill',
      label: 'Bill Requested',
      customNote: String(req.body.paymentMode || '').slice(0, 60),
      status: 'pending',
    });
    await Alert.create({
      title: `Bill Requested · Table ${tableId}`,
      description: `Guest requested the bill${call.customNote ? ` (${call.customNote})` : ''}`,
      category: 'Table',
      severity: 'warning',
      sourceLabel: 'QR Menu',
      tableId,
    });
    emitEvent('waiter:call', call);
    return res.status(201).json({ call, message: `Bill requested for Table ${tableId}!` });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

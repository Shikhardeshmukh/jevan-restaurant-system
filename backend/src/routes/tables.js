const express = require('express');
const Table = require('../models/Table');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { getOrCreateSettings } = require('./settings');
const { generateTableQrBundle, buildStandeeHtml, buildQrUrl } = require('../services/qrService');
const { emitEvent } = require('../services/socketService');
const { calculateOrderTotals } = require('../services/billingService');
const tableService = require('../services/tableService');
const Order = require('../models/Order');
const { withLock } = require('../utils/lock');

const CASHIERS = ['owner', 'manager', 'store-manager', 'cashier'];
const locked = (handler) => async (req, res, next) => {
  try {
    await withLock(`table:${req.params.tableId.toUpperCase()}`, () => handler(req, res));
  } catch (err) {
    next(err);
  }
};

const router = express.Router();

// GET /api/tables (staff apps)
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.zone && req.query.zone !== 'all') filter.zone = req.query.zone;
    if (req.query.floor && req.query.floor !== 'all') filter.floor = req.query.floor;
    if (req.query.status && req.query.status !== 'all') filter.status = req.query.status;
    const tables = await Table.find(filter).sort({ tableId: 1 });
    return res.json({ tables });
  } catch (err) {
    return next(err);
  }
});

// POST /api/tables (create table + auto-generate QR token)
router.post('/', requireAuth, requireRoles(...CASHIERS), async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    const rawId = String(req.body.tableId || req.body.id || '').trim().toUpperCase();
    if (!rawId) return res.status(400).json({ error: 'tableId is required.' });

    const { token, url } = buildQrUrl(rawId, settings.qrMenuUrl);
    const table = await Table.create({
      tableId: rawId,
      name: req.body.name || `Table ${rawId}`,
      zone: req.body.zone || 'AC',
      floor: req.body.floor || 'Ground Floor',
      section: req.body.section || req.body.zone || 'Main Hall',
      seats: Number(req.body.seats || req.body.capacity || 4),
      status: 'blank',
      qrActive: req.body.qrActive !== false,
      qrToken: token,
      qrUrl: url,
      qrGeneratedAt: new Date(),
    });
    emitEvent('table:updated', { action: 'created', table });
    return res.status(201).json({ table });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'Table ID already exists.' });
    }
    return next(err);
  }
});

// PUT /api/tables/:tableId/items  — save a table's order (creates the KOT for new items)
router.put('/:tableId/items', requireAuth, locked(async (req, res) => {
  res.json(await tableService.saveTableItems(req.params.tableId, req.body, req.user));
}));

// POST /api/tables/:tableId/print  — combined bill, or reprint of the last KOT
router.post('/:tableId/print', requireAuth, locked(async (req, res) => {
  const { job, bill } = await tableService.printTable(req.params.tableId, req.body);
  res.json({ job, bill });
}));

// POST /api/tables/:tableId/settle  — record payment for every open order and free the table
router.post('/:tableId/settle', requireAuth, requireRoles(...CASHIERS), locked(async (req, res) => {
  res.json(await tableService.settleTable(req.params.tableId, req.body, req.user));
}));

// DELETE /api/tables/:tableId — only an empty table with nothing unpaid
router.delete('/:tableId', requireAuth, requireRoles(...CASHIERS), locked(async (req, res) => {
  const id = req.params.tableId.toUpperCase();
  const open = await Order.countDocuments({ tableId: id, status: { $nin: ['completed', 'cancelled'] } });
  const table = await Table.findOne({ tableId: id });
  if (!table) return res.status(404).json({ error: `Table ${id} not found.` });
  if (open || table.status !== 'blank') return res.status(409).json({ error: `Table ${id} is in use.` });
  await table.deleteOne();
  emitEvent('table:updated', { action: 'deleted', tableId: id });
  return res.json({ deleted: true });
}));

// PUT /api/tables/:tableId (metadata only — prevents overwriting QR tokens or billing totals)
router.put('/:tableId', requireAuth, requireRoles(...CASHIERS), async (req, res, next) => {
  try {
    const id = req.params.tableId.toUpperCase();
    const update = {};
    for (const k of ['name', 'zone', 'floor', 'section', 'seats', 'qrActive', 'serverName']) {
      if (req.body[k] !== undefined) update[k] = req.body[k];
    }
    const table = await Table.findOneAndUpdate({ tableId: id }, update, {
      new: true,
      runValidators: true,
    });
    if (!table) return res.status(404).json({ error: `Table ${id} not found.` });
    emitEvent('table:updated', { action: 'updated', table });
    return res.json({ table });
  } catch (err) {
    return next(err);
  }
});

// POST /api/tables/:tableId/clear
// Clearing without payment voids the open orders, so only cashier and above may do it.
router.post('/:tableId/clear', requireAuth, requireRoles(...CASHIERS), async (req, res, next) => {
  try {
    const id = req.params.tableId.toUpperCase();
    await Order.updateMany(
      { tableId: id, status: { $nin: ['completed', 'cancelled'] } },
      { status: 'cancelled' }
    );
    const table = await Table.findOneAndUpdate(
      { tableId: id },
      {
        status: 'blank',
        guests: 0,
        serverName: '',
        billNo: '',
        kotNo: '',
        seatedAt: null,
        amount: 0,
        customerName: '',
        customerPhone: '',
        customerLocation: '',
        paymentMode: '',
        items: [],
        discount: 0,
        activeOrderId: null,
      },
      { new: true }
    );
    if (!table) return res.status(404).json({ error: `Table ${id} not found.` });
    emitEvent('table:updated', { action: 'cleared', table });
    return res.json({ table });
  } catch (err) {
    return next(err);
  }
});

// POST /api/tables/transfer-kot
router.post('/transfer-kot', requireAuth, async (req, res, next) => {
  try {
    const fromId = String(req.body.fromTableId || '').toUpperCase();
    const toId = String(req.body.toTableId || '').toUpperCase();
    if (!fromId || !toId || fromId === toId) {
      return res.status(400).json({ error: 'Provide two distinct table IDs (fromTableId, toTableId).' });
    }
    const [firstLock, secondLock] = [fromId, toId].sort();
    return await withLock(`table:${firstLock}`, () =>
      withLock(`table:${secondLock}`, async () => {
        const [source, target] = await Promise.all([
          Table.findOne({ tableId: fromId }),
          Table.findOne({ tableId: toId }),
        ]);
        if (!source || !target) return res.status(404).json({ error: 'Source or target table not found.' });

        const settings = await getOrCreateSettings();
        const mergedItems = [...(target.items || []), ...(source.items || [])];
        const totals = calculateOrderTotals(mergedItems, {
          cgstRate: settings.cgstRate,
          sgstRate: settings.sgstRate,
          serviceChargeRate: settings.serviceChargeRate,
          discount: target.discount || 0,
        });

        target.items = mergedItems;
        target.amount = totals.grandTotal;
        target.status = 'running';
        target.kotNo = target.kotNo || source.kotNo;
        target.guests = Math.max(target.guests || 0, source.guests || 0);
        target.serverName = target.serverName || source.serverName;
        target.seatedAt = target.seatedAt || source.seatedAt || new Date();

        source.status = 'blank';
        source.items = [];
        source.amount = 0;
        source.discount = 0;
        source.guests = 0;
        source.kotNo = '';
        source.billNo = '';
        source.seatedAt = null;
        source.activeOrderId = null;

        await Promise.all([target.save(), source.save()]);
        // Move the unpaid orders too, so they are billed on the new table.
        await Order.updateMany(
          { tableId: fromId, status: { $nin: ['completed', 'cancelled'] } },
          { tableId: toId, tableLabel: toId }
        );
        emitEvent('table:updated', { action: 'transferred', fromTableId: fromId, toTableId: toId, source, target });
        return res.json({ source, target });
      })
    );
  } catch (err) {
    return next(err);
  }
});

// GET /api/tables/:tableId/qr (Real scannable QR code PNG + SVG + signed geofenced URL)
router.get('/:tableId/qr', requireAuth, requireRoles(...CASHIERS), async (req, res, next) => {
  try {
    const id = req.params.tableId.toUpperCase();
    const table = await Table.findOne({ tableId: id });
    if (!table) return res.status(404).json({ error: `Table ${id} not found.` });

    const settings = await getOrCreateSettings();
    const bundle = await generateTableQrBundle(table, settings);

    table.qrToken = bundle.token;
    table.qrUrl = bundle.url;
    table.qrGeneratedAt = new Date();
    await table.save();

    if (req.query.format === 'html') {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.send(buildStandeeHtml(bundle, settings));
    }

    return res.json({ qr: bundle });
  } catch (err) {
    return next(err);
  }
});

// GET /api/tables/qr/all (Generate all table-wise QRs in one call)
router.get('/qr/all', requireAuth, requireRoles(...CASHIERS), async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    const tables = await Table.find().sort({ tableId: 1 });
    const qrList = await Promise.all(tables.map((t) => generateTableQrBundle(t, settings)));
    return res.json({
      count: qrList.length,
      geofence: settings.geofence,
      qrCodes: qrList,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

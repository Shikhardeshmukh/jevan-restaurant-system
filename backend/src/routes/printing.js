const express = require('express');
const Order = require('../models/Order');
const { PrintJob } = require('../models/Operations');
const { requireAuth, requireRoles, requireRelayKey } = require('../middleware/auth');
const config = require('../config/env');
const { getOrCreateSettings } = require('./settings');
const {
  buildBillEscPos,
  buildKotEscPos,
  buildTestSlipEscPos,
  resolvePrinter,
  dispatchPrintJob,
  sendRawTcp,
} = require('../services/escposPrinterService');
const { emitEvent } = require('../services/socketService');

const router = express.Router();
const PRINTER_MANAGERS = ['owner', 'manager', 'store-manager', 'cashier'];
const PRIVATE_IP_RE = /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;

// POST /api/print/bill (Print 80mm Customer GST Bill by orderId OR inline bill payload)
router.post('/bill', requireAuth, async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    let orderDoc = null;
    if (req.body.orderId) {
      orderDoc = await Order.findById(req.body.orderId);
      if (!orderDoc) return res.status(404).json({ error: 'Order not found.' });
    }
    const orderData = orderDoc || req.body.order;
    if (!orderData || !Array.isArray(orderData.items)) {
      return res.status(400).json({ error: 'Provide orderId or order object with items[].' });
    }

    const printer = resolvePrinter(settings, 'billing', req.body.printerId);
    const payload = buildBillEscPos(orderData, settings, printer);
    const job = await dispatchPrintJob({
      jobType: 'bill',
      printer,
      settings,
      payload,
      referenceNo: orderData.billNo || 'DRAFT',
      tableId: orderData.tableId || '',
      orderId: orderDoc?._id || null,
    });

    if (orderDoc) {
      orderDoc.billPrintedCount += 1;
      await orderDoc.save();
    }

    emitEvent('print:job', { id: job._id, jobType: job.jobType, status: job.status, printerName: job.printerName });
    return res.json({ job, previewText: payload.previewText });
  } catch (err) {
    return next(err);
  }
});

// POST /api/print/kot (Print 80mm Kitchen Order Ticket)
router.post('/kot', requireAuth, async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    let orderDoc = null;
    if (req.body.orderId) {
      orderDoc = await Order.findById(req.body.orderId);
      if (!orderDoc) return res.status(404).json({ error: 'Order not found.' });
    }
    const orderData = orderDoc || req.body.order;
    if (!orderData || !Array.isArray(orderData.items)) {
      return res.status(400).json({ error: 'Provide orderId or order object with items[].' });
    }

    const printer = resolvePrinter(settings, 'kitchen', req.body.printerId);
    const payload = buildKotEscPos(orderData, settings, printer, { reprint: Boolean(req.body.reprint) });
    const job = await dispatchPrintJob({
      jobType: 'kot',
      printer,
      settings,
      payload,
      referenceNo: orderData.kotNo || 'KOT-NEW',
      tableId: orderData.tableId || '',
      orderId: orderDoc?._id || null,
    });

    if (orderDoc) {
      orderDoc.kotPrintedCount += 1;
      await orderDoc.save();
    }

    emitEvent('print:job', { id: job._id, jobType: job.jobType, status: job.status, printerName: job.printerName });
    return res.json({ job, previewText: payload.previewText });
  } catch (err) {
    return next(err);
  }
});

// POST /api/print/test (Send a test slip to a configured 80mm LAN IP printer)
router.post('/test', requireAuth, requireRoles(...PRINTER_MANAGERS), async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    const role = req.body.role || 'billing';
    const printer = resolvePrinter(settings, role, req.body.printerId);
    let overridePrinter = printer;
    if (req.body.ip) {
      const ip = String(req.body.ip).trim();
      const port = Number(req.body.port) || 9100;
      if (config.env === 'production' && !PRIVATE_IP_RE.test(ip)) {
        return res.status(400).json({ error: 'Only local LAN IP addresses are allowed for thermal printers.' });
      }
      if (port < 1 || port > 65535) {
        return res.status(400).json({ error: 'Invalid printer port.' });
      }
      overridePrinter = { ...(printer.toObject?.() || printer), ip, port };
    }

    const payload = buildTestSlipEscPos(overridePrinter, settings);
    const job = await dispatchPrintJob({
      jobType: 'test',
      printer: overridePrinter,
      settings,
      payload,
      referenceNo: 'TEST-PRINT',
    });

    return res.json({ job, previewText: payload.previewText });
  } catch (err) {
    return next(err);
  }
});

// POST /api/print/preview (Staff preview of exact 48-char 80mm slip without touching hardware)
router.post('/preview', requireAuth, async (req, res) => {
  const settings = await getOrCreateSettings();
  const type = req.body.type === 'kot' ? 'kot' : 'bill';
  const paperWidth = req.body.paperWidth === '58mm' ? '58mm' : '80mm';
  const order = req.body.order || {
    billNo: 'B-1042',
    kotNo: 'KOT-1042',
    tableId: 'A1',
    floorZone: 'AC',
    orderType: 'Dine In',
    source: 'POS',
    serverName: 'Captain Amit',
    customerName: 'Walk-in Guest',
    items: [
      { name: 'Paneer Butter Masala', portion: 'Full', quantity: 1, unitPrice: 280, lineTotal: 280 },
      { name: 'Butter Naan', portion: 'Full', quantity: 2, unitPrice: 80, lineTotal: 160, notes: 'Extra butter' },
    ],
    subtotal: 440,
    discount: 0,
    cgstRate: 2.5,
    sgstRate: 2.5,
    cgst: 11,
    sgst: 11,
    roundOff: 0,
    grandTotal: 462,
    paymentMode: 'UPI',
    paymentStatus: 'Paid',
  };
  const printer = { paperWidth, charsPerLine: paperWidth === '58mm' ? 32 : 48, buzzer: true, autoCut: true };
  const payload =
    type === 'kot'
      ? buildKotEscPos(order, settings, printer)
      : buildBillEscPos(order, settings, printer);
  return res.json({ type, paperWidth, charsPerLine: payload.charsPerLine, previewText: payload.previewText });
});

// GET /api/print/jobs (Recent print jobs)
router.get('/jobs', requireAuth, async (req, res, next) => {
  try {
    const jobs = await PrintJob.find().sort({ createdAt: -1 }).limit(50);
    return res.json({ jobs });
  } catch (err) {
    return next(err);
  }
});

// ==========================================================
// LOCAL LAN PRINT RELAY ENDPOINTS (for cloud deployments!)
// ==========================================================

// GET /api/print/relay/pending (Protected by X-Relay-Key header; atomically claims jobs)
router.get('/relay/pending', requireRelayKey, async (req, res, next) => {
  try {
    const staleBefore = new Date(Date.now() - 2 * 60 * 1000);
    // Re-queue jobs whose relay crashed before acknowledging
    await PrintJob.updateMany(
      { status: 'printing', mode: 'relay-queue', claimedAt: { $lt: staleBefore } },
      { status: 'queued', claimedAt: null }
    );

    const claimed = [];
    for (let i = 0; i < 10; i++) {
      const job = await PrintJob.findOneAndUpdate(
        { status: 'queued', mode: 'relay-queue' },
        { status: 'printing', claimedAt: new Date() },
        { sort: { createdAt: 1 }, new: true }
      );
      if (!job) break;
      claimed.push(job);
    }
    return res.json({ jobs: claimed });
  } catch (err) {
    return next(err);
  }
});

// POST /api/print/relay/:id/ack
router.post('/relay/:id/ack', requireRelayKey, async (req, res, next) => {
  try {
    const { success, errorMessage } = req.body;
    const job = await PrintJob.findById(req.params.id);
    if (!job) return res.status(404).json({ error: 'Print job not found.' });
    job.attempts += 1;
    job.claimedAt = null;
    if (success) {
      job.status = 'printed';
      job.printedAt = new Date();
      job.errorMessage = '';
    } else {
      job.status = job.attempts >= 5 ? 'failed' : 'queued';
      job.errorMessage = String(errorMessage || 'Relay print failed').slice(0, 300);
    }
    await job.save();
    emitEvent('print:job', { id: job._id, status: job.status, referenceNo: job.referenceNo });
    return res.json({ job });
  } catch (err) {
    return next(err);
  }
});

// Helper route: retry direct TCP print for a failed job
router.post('/jobs/:id/retry', requireAuth, requireRoles(...PRINTER_MANAGERS), async (req, res, next) => {
  try {
    const job = await PrintJob.findById(req.params.id);
    if (!job) return res.status(404).json({ error: 'Print job not found.' });
    const buf = Buffer.from(job.rawBase64, 'base64');
    job.attempts += 1;
    try {
      await sendRawTcp(job.printerIp, job.printerPort, buf);
      job.status = 'printed';
      job.printedAt = new Date();
      job.errorMessage = '';
    } catch (err) {
      job.status = 'failed';
      job.errorMessage = err.message;
    }
    await job.save();
    return res.json({ job });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

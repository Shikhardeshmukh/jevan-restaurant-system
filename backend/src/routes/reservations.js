const express = require('express');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const Reservation = require('../models/Reservation');
const Table = require('../models/Table');
const { Alert } = require('../models/Operations');
const { requireAuth } = require('../middleware/auth');
const { emitEvent } = require('../services/socketService');

const Settings = require('../models/Settings');
const { TIME_SLOTS, localDate, bookedTableIds, validateBooking } = require('../services/bookingRules');
const { withLock } = require('../utils/lock');

const slotMinutes = async () => (await Settings.findOne({ key: 'default' }))?.bookingSlotMinutes || 90;

const router = express.Router();
const publicRouter = express.Router();

const bookingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many booking attempts. Please try again shortly.' },
});

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
async function generateUniqueConfirmationCode() {
  for (let attempt = 0; attempt < 8; attempt++) {
    let suffix = '';
    for (let i = 0; i < 6; i++) {
      suffix += ALPHABET[crypto.randomInt(0, ALPHABET.length)];
    }
    const code = `JEV-${suffix}`;
    const exists = await Reservation.exists({ confirmationCode: code });
    if (!exists) return code;
  }
  return `JEV-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

const VALID_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ALLOWED_STATUSES = ['Pending', 'Confirmed', 'Seated', 'Completed', 'Cancelled', 'No-Show'];

function sanitizePublicReservation(r) {
  return {
    confirmationCode: r.confirmationCode,
    guestName: r.guestName,
    tableId: r.tableId,
    floorZone: r.floorZone,
    partySize: r.partySize,
    date: r.date,
    time: r.time,
    occasion: r.occasion || '',
    notes: r.notes || '',
    status: r.status,
    source: r.source,
    createdAt: r.createdAt,
  };
}

// ==========================================================
// PUBLIC WEBSITE TABLE BOOKING ENDPOINTS (for jevanrestaurant.in)
// ==========================================================

// GET /api/public/availability?date=YYYY-MM-DD&time=19:30&partySize=4&zone=Any
publicRouter.get('/availability', bookingLimiter, async (req, res, next) => {
  try {
    const date = String(req.query.date || localDate());
    if (!VALID_DATE_RE.test(date)) {
      return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD.' });
    }
    const time = req.query.time ? String(req.query.time) : null;
    const rawSize = Number(req.query.partySize || req.query.guests || 2);
    const partySize = Math.min(30, Math.max(1, Number.isFinite(rawSize) ? Math.floor(rawSize) : 2));
    const zone = req.query.zone && req.query.zone !== 'Any' ? String(req.query.zone).trim() : null;

    const tableQuery = { seats: { $gte: partySize } };
    if (zone) tableQuery.zone = zone;
    const eligibleTables = await Table.find(tableQuery).sort({ seats: 1, tableId: 1 });

    const existing = await Reservation.find({
      date,
      status: { $in: ['Pending', 'Confirmed', 'Seated'] },
    });

    const zones = await Table.distinct('zone');

    const duration = await slotMinutes();
    if (time) {
      const invalid = validateBooking({ date, time, partySize, guestPhone: '0000000000' });
      if (invalid) {
        return res.json({ date, time, partySize, available: false, availableTables: [], zones, reason: invalid });
      }
      const bookedIds = bookedTableIds(existing, time, duration);
      const availableTables = eligibleTables
        .filter((t) => !bookedIds.has(t.tableId))
        .map((t) => ({
          tableId: t.tableId,
          zone: t.zone,
          floor: t.floor,
          seats: t.seats,
        }));
      return res.json({
        date,
        time,
        partySize,
        available: availableTables.length > 0,
        availableTables,
        zones,
      });
    }

    const now = new Date();
    const slots = TIME_SLOTS.map((slot) => {
      const bookedIds = bookedTableIds(existing, slot, duration);
      const past = validateBooking({ date, time: slot, partySize, guestPhone: '0000000000' }, now);
      const freeCount = past ? 0 : eligibleTables.filter((t) => !bookedIds.has(t.tableId)).length;
      return { time: slot, available: freeCount > 0, freeTables: freeCount };
    });

    return res.json({ date, partySize, zones, slots, slotDurationMinutes: duration });
  } catch (err) {
    return next(err);
  }
});

// POST /api/public/reservations (Book table directly from jevanrestaurant.in)
publicRouter.post('/reservations', bookingLimiter, async (req, res, next) => {
  try {
    const {
      guestName,
      guestPhone,
      guestEmail = '',
      date,
      time,
      partySize,
      floorZone = 'Any',
      tableId = '',
      occasion = '',
      notes = '',
      allowZoneFallback = true,
      source: _ignored,
    } = req.body;
    const source = 'Website';

    if (!guestName || !guestPhone || !date || !time || !partySize) {
      return res.status(400).json({
        error: 'guestName, guestPhone, date, time, and partySize are required.',
      });
    }
    const invalid = validateBooking({ date, time, partySize: Number(partySize), guestPhone });
    if (invalid) return res.status(400).json({ error: invalid });
    const size = Number(partySize);
    const last10Phone = String(guestPhone).replace(/\D/g, '').slice(-10);

    // One booking per date at a time, so two visitors cannot grab the same table.
    return await withLock(`booking:${date}`, async () => {
      const sameDay = await Reservation.find({ date, status: { $in: ['Pending', 'Confirmed', 'Seated'] } });

      // Prevent one phone number from hoarding too many tables on the same day
      const samePhoneActive = sameDay.filter(
        (r) => String(r.guestPhone || '').replace(/\D/g, '').slice(-10) === last10Phone
      );
      if (samePhoneActive.length >= 3) {
        return res.status(429).json({
          error: 'You already have 3 active bookings for this date. Please call the restaurant for group bookings.',
        });
      }

      const taken = bookedTableIds(sameDay, time, await slotMinutes());

      let assignedTable = null;
      let zoneFallback = false;
      if (tableId) {
        const requested = await Table.findOne({ tableId: String(tableId).toUpperCase() });
        if (!requested) {
          return res.status(404).json({ error: `Table ${tableId} does not exist.` });
        }
        if (requested.seats < size) {
          return res.status(400).json({ error: `Table ${requested.tableId} seats only ${requested.seats}.` });
        }
        if (taken.has(requested.tableId)) {
          return res.status(409).json({
            error: `Table ${requested.tableId} is already reserved at ${time} on ${date}. Please choose another table or time slot.`,
          });
        }
        assignedTable = requested;
      } else {
        const query = { seats: { $gte: size } };
        if (floorZone && floorZone !== 'Any') query.zone = String(floorZone).trim();
        const candidates = await Table.find(query).sort({ seats: 1, tableId: 1 });
        assignedTable = candidates.find((t) => !taken.has(t.tableId)) || null;
        if (!assignedTable && floorZone !== 'Any' && allowZoneFallback !== false) {
          // Fallback across any zone if requested zone is full, and inform the guest clearly
          const anyZone = await Table.find({ seats: { $gte: size } }).sort({ seats: 1, tableId: 1 });
          assignedTable = anyZone.find((t) => !taken.has(t.tableId)) || null;
          if (assignedTable) zoneFallback = true;
        }
      }

      if (!assignedTable) {
        return res.status(409).json({
          error: `No tables are available for ${size} guests on ${date} at ${time}. Please pick another time slot.`,
        });
      }

      const confirmationCode = await generateUniqueConfirmationCode();
      const reservation = await Reservation.create({
        confirmationCode,
        guestName: String(guestName).trim().slice(0, 80),
        guestPhone: String(guestPhone).trim().slice(0, 20),
        guestEmail: String(guestEmail).trim().slice(0, 120),
        tableId: assignedTable.tableId,
        floorZone: assignedTable.zone,
        partySize: size,
        date,
        time,
        occasion: String(occasion).trim().slice(0, 80),
        notes: String(notes).trim().slice(0, 300),
        source,
        status: 'Confirmed',
      });

      await Alert.create({
        title: `New Website Booking · ${assignedTable.tableId}`,
        description: `${reservation.guestName} (${size} guests) · ${date} at ${time} · Code ${confirmationCode}`,
        category: 'Reservation',
        severity: 'info',
        sourceLabel: source,
        tableId: assignedTable.tableId,
      });

      emitEvent('reservation:new', reservation);

      const zoneNote = zoneFallback
        ? ` Note: ${floorZone} was full, so we assigned ${assignedTable.zone}.`
        : '';
      return res.status(201).json({
        reservation: sanitizePublicReservation(reservation),
        zoneFallback,
        message: `Table ${assignedTable.tableId} (${assignedTable.zone}) confirmed for ${reservation.guestName}!${zoneNote}`,
      });
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/public/reservations/:code?phone=9822011111
publicRouter.get('/reservations/:code', bookingLimiter, async (req, res, next) => {
  try {
    const code = req.params.code.trim().toUpperCase();
    const reservation = await Reservation.findOne({ confirmationCode: code });
    const last10 = (v) => String(v || '').replace(/\D/g, '').slice(-10);
    if (!reservation || last10(req.query.phone).length < 10 || last10(req.query.phone) !== last10(reservation.guestPhone)) {
      return res.status(404).json({ error: 'No booking matches that code and phone number.' });
    }
    return res.json({ reservation: sanitizePublicReservation(reservation) });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/public/reservations/:code/cancel
publicRouter.patch('/reservations/:code/cancel', bookingLimiter, async (req, res, next) => {
  try {
    const code = req.params.code.trim().toUpperCase();
    const phone = String(req.body.guestPhone || '').replace(/\D/g, '').slice(-10);
    const reservation = await Reservation.findOne({ confirmationCode: code });
    if (!reservation) return res.status(404).json({ error: 'Reservation not found.' });

    const storedDigits = reservation.guestPhone.replace(/\D/g, '').slice(-10);
    if (!phone || storedDigits !== phone) {
      return res.status(403).json({ error: 'Phone number does not match this reservation.' });
    }

    if (!['Pending', 'Confirmed'].includes(reservation.status)) {
      return res.status(409).json({
        error: `This reservation cannot be cancelled because its status is "${reservation.status}".`,
      });
    }
    if (reservation.date < localDate()) {
      return res.status(409).json({ error: 'Past reservations cannot be cancelled online.' });
    }

    reservation.status = 'Cancelled';
    reservation.cancelledAt = new Date();
    reservation.cancelReason = String(req.body.reason || 'Cancelled by guest').trim().slice(0, 200);
    await reservation.save();

    await Alert.create({
      title: `Booking Cancelled · ${reservation.tableId}`,
      description: `${reservation.guestName} cancelled code ${reservation.confirmationCode} (${reservation.date} ${reservation.time}).`,
      category: 'Reservation',
      severity: 'warning',
      sourceLabel: 'Website',
      tableId: reservation.tableId,
    });

    emitEvent('reservation:updated', reservation);
    return res.json({ reservation: sanitizePublicReservation(reservation), message: 'Reservation cancelled.' });
  } catch (err) {
    return next(err);
  }
});

// ==========================================================
// AUTHENTICATED STAFF / POS / OWNER RESERVATION ENDPOINTS
// ==========================================================

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.date) filter.date = String(req.query.date);
    if (req.query.status && req.query.status !== 'all') filter.status = String(req.query.status);
    const reservations = await Reservation.find(filter).sort({ date: 1, time: 1, createdAt: -1 });
    return res.json({ reservations });
  } catch (err) {
    return next(err);
  }
});

// Staff booking taken at the counter or on the phone
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { guestName, guestPhone, guestEmail = '', date, time, tableId, occasion = '', notes = '' } = req.body;
    const partySize = Number(req.body.partySize);
    if (!guestName || !guestPhone || !tableId || !VALID_DATE_RE.test(String(date)) || !/^\d{2}:\d{2}$/.test(String(time)) || !(partySize >= 1 && partySize <= 30)) {
      return res.status(400).json({ error: 'Name, phone, table, date (YYYY-MM-DD), time (HH:MM) and guests (1-30) are required.' });
    }
    return await withLock(`booking:${date}`, async () => {
      const table = await Table.findOne({ tableId: String(tableId).toUpperCase() });
      if (!table) return res.status(404).json({ error: `Table ${tableId} does not exist.` });
      if (table.seats < partySize) {
        return res.status(400).json({ error: `Table ${table.tableId} seats only ${table.seats}.` });
      }
      const sameDay = await Reservation.find({ date, status: { $in: ['Pending', 'Confirmed', 'Seated'] } });
      if (bookedTableIds(sameDay, time, await slotMinutes()).has(table.tableId)) {
        return res.status(409).json({ error: `Table ${table.tableId} is already booked around ${time}.` });
      }
      const reservation = await Reservation.create({
        confirmationCode: await generateUniqueConfirmationCode(),
        guestName: String(guestName).trim().slice(0, 80),
        guestPhone: String(guestPhone).trim().slice(0, 20),
        guestEmail: String(guestEmail).trim().slice(0, 120),
        date,
        time,
        partySize,
        tableId: table.tableId,
        floorZone: table.zone,
        occasion: String(occasion).trim().slice(0, 80),
        notes: String(notes).trim().slice(0, 300),
        source: 'POS',
        status: 'Confirmed',
      });
      emitEvent('reservation:new', reservation);
      return res.status(201).json({ reservation });
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/status', requireAuth, async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({ error: `Invalid reservation status: ${status}` });
    }
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) return res.status(404).json({ error: 'Reservation not found.' });

    if (['Cancelled', 'Completed', 'No-Show'].includes(reservation.status) && status === 'Seated') {
      return res.status(409).json({ error: `Cannot seat a ${reservation.status} reservation.` });
    }

    if (status === 'Seated' && reservation.tableId) {
      const existingTable = await Table.findOne({ tableId: reservation.tableId });
      if (existingTable && !['blank', 'paid'].includes(existingTable.status)) {
        return res.status(409).json({ error: `Table ${reservation.tableId} is currently occupied (${existingTable.status}).` });
      }
      const table = await Table.findOneAndUpdate(
        { tableId: reservation.tableId },
        {
          status: 'running',
          guests: reservation.partySize,
          customerName: reservation.guestName,
          customerPhone: reservation.guestPhone,
          seatedAt: new Date(),
        },
        { new: true }
      );
      if (table) emitEvent('table:updated', { action: 'reservation-seated', table });
      reservation.seatedAt = new Date();
    } else if (status === 'Cancelled') {
      reservation.cancelledAt = new Date();
    }

    reservation.status = status;
    await reservation.save();
    emitEvent('reservation:updated', reservation);
    return res.json({ reservation });
  } catch (err) {
    return next(err);
  }
});

module.exports = { reservationsRouter: router, publicReservationsRouter: publicRouter };

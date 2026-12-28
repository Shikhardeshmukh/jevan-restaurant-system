const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../../src/app');
const { seedDatabase } = require('../../src/seedData');
const Settings = require('../../src/models/Settings');

let mongoServer;
let ownerToken;
let captainToken;
let qrTokenT01;
let createdOrderId;
let createdReservationCode;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await seedDatabase({ onlyIfEmpty: false });
  // Ensure relay-queue mode so print jobs are deterministically created & inspectable
  await Settings.findOneAndUpdate({ key: 'default' }, { 'printing.mode': 'relay-queue' });
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('Jevan Restaurant Backend — Full Integration Suite', () => {
  test('GET /api/health returns connected MongoDB and 300m geofence', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
    expect(res.body.geofenceRadiusMeters).toBe(300);
  });

  test('POST /api/auth/login authenticates owner and captain, enforces portal guard', async () => {
    const bad = await request(app).post('/api/auth/login').send({ username: 'owner', password: 'wrong' });
    expect(bad.status).toBe(401);

    const owner = await request(app).post('/api/auth/login').send({ username: 'owner', password: 'owner123', portal: 'outlets' });
    expect(owner.status).toBe(200);
    expect(owner.body.token).toBeTruthy();
    ownerToken = owner.body.token;

    // Store manager cannot access outlets portal
    const denied = await request(app).post('/api/auth/login').send({ username: 'manager', password: 'manager123', portal: 'outlets' });
    expect(denied.status).toBe(403);

    const cap = await request(app).post('/api/auth/login').send({ username: 'captain', password: 'captain123', portal: 'captain' });
    expect(cap.status).toBe(200);
    captainToken = cap.body.token;
  });

  test('GET /api/public/menu returns seeded menu items & categories', async () => {
    const res = await request(app).get('/api/public/menu');
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThanOrEqual(10);
    expect(res.body.categories).toContain('Main Course');
  });

  test('GET /api/tables/T01/qr generates real scannable PNG/SVG QR with signed token', async () => {
    expect((await request(app).get('/api/tables/T01/qr')).status).toBe(401); // staff only
    const res = await request(app).get('/api/tables/T01/qr').set('Authorization', `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.qr.tableId).toBe('T01');
    expect(res.body.qr.pngDataUrl).toMatch(/^data:image\/png;base64,/);
    expect(res.body.qr.geofenceRadiusMeters).toBe(300);
    qrTokenT01 = res.body.qr.token;
  });

  test('QR ordering enforces 300m geofence and signed token server-side', async () => {
    // 1. Tampered token rejected
    const badTok = await request(app)
      .post('/api/qr/order')
      .send({
        tableId: 'T01',
        token: 'tampered.token',
        items: [{ name: 'Paneer Butter Masala', quantity: 1 }],
        location: { lat: 18.5204, lng: 73.8567 },
      });
    expect(badTok.status).toBe(403);

    // 2. Outside 300m rejected (~667m away)
    const outside = await request(app)
      .post('/api/qr/order')
      .send({
        tableId: 'T01',
        token: qrTokenT01,
        items: [{ name: 'Paneer Butter Masala', quantity: 1 }],
        location: { lat: 18.5264, lng: 73.8567, accuracyMeters: 10 },
      });
    expect(outside.status).toBe(403);
    expect(outside.body.code).toBe('OUTSIDE_GEOFENCE');

    // 3. Inside 300m succeeds & ignores client-tampered price!
    const inside = await request(app)
      .post('/api/qr/order')
      .send({
        tableId: 'T01',
        token: qrTokenT01,
        items: [{ name: 'Paneer Butter Masala', portion: 'Full', quantity: 2, unitPrice: 1 }],
        location: { lat: 18.5214, lng: 73.8567, accuracyMeters: 10 },
        notes: 'Less spicy',
      });
    expect(inside.status).toBe(201);
    expect(inside.body.order.subtotal).toBe(560); // 2 * 280 from DB, NOT 2 * 1!
    expect(inside.body.order.grandTotal).toBe(588); // 560 + 5% GST
    expect(inside.body.geofence.allowed).toBe(true);
    expect(inside.body.printJob).toBeTruthy();
    createdOrderId = inside.body.order._id;
  });

  test('Public Website Table Booking prevents double booking & supports guest cancellation', async () => {
    const date = new Date(Date.now() + 10 * 86400000).toLocaleDateString('en-CA');
    const avail = await request(app).get(`/api/public/availability?date=${date}&partySize=6&zone=AC`);
    expect(avail.status).toBe(200);
    expect(avail.body.slots.length).toBeGreaterThan(0);

    const book = await request(app).post('/api/public/reservations').send({
      guestName: 'Vikram Kulkarni',
      guestPhone: '+91 98220 77665',
      date,
      time: '20:00',
      partySize: 4,
      tableId: 'T02',
      source: 'Website',
    });
    expect(book.status).toBe(201);
    expect(book.body.reservation.tableId).toBe('T02');
    createdReservationCode = book.body.reservation.confirmationCode;

    // Duplicate booking for same table/date/time must return 409 Conflict
    const dup = await request(app).post('/api/public/reservations').send({
      guestName: 'Other Guest',
      guestPhone: '+91 99999 88888',
      date,
      time: '20:00',
      partySize: 4,
      tableId: 'T02',
    });
    expect(dup.status).toBe(409);

    // Wrong phone cannot cancel
    const badCancel = await request(app)
      .patch(`/api/public/reservations/${createdReservationCode}/cancel`)
      .send({ guestPhone: '0000000000' });
    expect(badCancel.status).toBe(403);

    // Correct phone cancels
    const okCancel = await request(app)
      .patch(`/api/public/reservations/${createdReservationCode}/cancel`)
      .send({ guestPhone: '9822077665' });
    expect(okCancel.status).toBe(200);
    expect(okCancel.body.reservation.status).toBe('Cancelled');
  });

  test('Captain updates KOT -> POS generates 80mm bill -> settles payment -> clears table -> Relay fetches print jobs', async () => {
    const ready = await request(app)
      .patch(`/api/orders/${createdOrderId}/status`)
      .set('Authorization', `Bearer ${captainToken}`)
      .send({ status: 'ready' });
    expect(ready.status).toBe(200);
    expect(ready.body.order.status).toBe('ready');

    const bill = await request(app)
      .post(`/api/orders/${createdOrderId}/bill`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ print: true });
    expect(bill.status).toBe(200);
    expect(bill.body.order.billNo).toMatch(/^B-/);
    expect(bill.body.printJob.previewText).toContain('TAX INVOICE');

    const settle = await request(app)
      .post(`/api/orders/${createdOrderId}/settle`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ paymentMode: 'UPI', clearTable: true });
    expect(settle.status).toBe(200);
    expect(settle.body.order.paymentStatus).toBe('Paid');

    // Table T01 must now be blank
    const tables = await request(app).get('/api/tables').set('Authorization', `Bearer ${ownerToken}`);
    const t01 = tables.body.tables.find((t) => t.tableId === 'T01');
    expect(t01.status).toBe('blank');

    // Relay picks up queued 80mm KOT + Bill jobs and acknowledges them
    const pending = await request(app)
      .get('/api/print/relay/pending')
      .set('x-relay-key', 'jevan-print-relay-dev-only');
    expect(pending.status).toBe(200);
    expect(pending.body.jobs.length).toBeGreaterThanOrEqual(2);

    const ack = await request(app)
      .post(`/api/print/relay/${pending.body.jobs[0]._id}/ack`)
      .set('x-relay-key', 'jevan-print-relay-dev-only')
      .send({ success: true });
    expect(ack.status).toBe(200);
    expect(ack.body.job.status).toBe('printed');

    // Dashboard KPIs reflect completed ₹588 revenue
    const dash = await request(app).get('/api/dashboard/summary').set('Authorization', `Bearer ${ownerToken}`);
    expect(dash.status).toBe(200);
    expect(dash.body.kpis.totalRevenue).toBeGreaterThanOrEqual(588);
  });

  const asOwner = (req) => req.set('Authorization', `Bearer ${ownerToken}`);
  const asCaptain = (req) => req.set('Authorization', `Bearer ${captainToken}`);
  const inside = { lat: 18.5204, lng: 73.8567, accuracyMeters: 10 };

  test('QR order and waiter call are refused without the table token', async () => {
    const order = await request(app).post('/api/qr/order')
      .send({ tableId: 'T03', items: [{ name: 'Jeera Rice', quantity: 1 }], location: inside });
    expect(order.status).toBe(403);
    const call = await request(app).post('/api/qr/call-waiter').send({ tableId: 'T03', location: inside });
    expect(call.status).toBe(403);
  });

  test('POS save -> combined bill -> settle records the sale once', async () => {
    const line = (quantity) => ({ name: 'Jeera Rice', price: 1, quantity });
    const first = await asOwner(request(app).put('/api/tables/T05/items')).send({ baseItems: [], items: [line(2)] });
    expect(first.status).toBe(200);
    expect(first.body.table.items[0].price).toBe(180); // menu price, not the price sent

    const second = await asCaptain(request(app).put('/api/tables/T05/items'))
      .send({ baseItems: [line(2)], items: [line(3)] });
    expect(second.body.table.items.reduce((s, i) => s + i.quantity, 0)).toBe(3);

    const cancel = await asCaptain(request(app).put('/api/tables/T05/items'))
      .send({ baseItems: [line(3)], items: [line(1)] });
    expect(cancel.status).toBe(403);

    const settled = await asOwner(request(app).post('/api/tables/T05/settle')).send({ paymentType: 'Cash' });
    expect(settled.status).toBe(200);
    expect(settled.body.grandTotal).toBe(567); // 3 x 180 + 5%
    expect(settled.body.table.status).toBe('blank');

    const orders = await asOwner(request(app).get('/api/orders?tableId=T05'));
    expect(orders.body.orders.reduce((s, o) => s + o.grandTotal, 0)).toBe(567);
    const again = await asOwner(request(app).post('/api/tables/T05/settle')).send({ paymentType: 'Cash' });
    expect(again.status).toBe(400);
  });

  test('Booking rejects past dates and overlapping sittings on one table', async () => {
    const date = new Date(Date.now() + 12 * 86400000).toLocaleDateString('en-CA');
    const guest = { guestName: 'Asha', guestPhone: '9822011111', partySize: 2, tableId: 'T02' };
    const past = await request(app).post('/api/public/reservations').send({ ...guest, date: '2020-01-01', time: '19:00' });
    expect(past.status).toBe(400);
    const ok = await request(app).post('/api/public/reservations').send({ ...guest, date, time: '19:00' });
    expect(ok.status).toBe(201);
    const clash = await request(app).post('/api/public/reservations').send({ ...guest, date, time: '19:30' });
    expect(clash.status).toBe(409);
    const snoop = await request(app).get(`/api/public/reservations/${ok.body.reservation.confirmationCode}`);
    expect(snoop.status).toBe(404);
  });

  test('Production hardening: /booking allows iframe on jevanrestaurant.in, /print/preview requires auth, manager role works, orders re-price server-side', async () => {
    const bookingPage = await request(app).get('/booking');
    expect(bookingPage.status).toBe(200);
    expect(bookingPage.headers['x-frame-options']).toBeUndefined();
    expect(bookingPage.headers['content-security-policy']).toContain('https://www.jevanrestaurant.in');

    expect((await request(app).post('/api/print/preview').send({ type: 'bill' })).status).toBe(401);

    const mgrLogin = await request(app).post('/api/auth/login').send({ username: 'manager', password: 'manager123' });
    expect(mgrLogin.status).toBe(200);
    const mgrUsers = await request(app).get('/api/auth/users').set('Authorization', `Bearer ${mgrLogin.body.token}`);
    expect(mgrUsers.status).toBe(200);

    const tamperedOrder = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${captainToken}`)
      .send({
        orderType: 'Takeaway',
        autoPrintKot: false,
        discount: 500,
        items: [{ name: 'Paneer Butter Masala', portion: 'Full', quantity: 1, unitPrice: 1 }],
      });
    expect(tamperedOrder.status).toBe(201);
    expect(tamperedOrder.body.order.subtotal).toBe(280);
    expect(tamperedOrder.body.order.discount).toBe(0);

    const badAvail = await request(app).get('/api/public/availability?date=not-a-date');
    expect(badAvail.status).toBe(400);

    const date = new Date(Date.now() + 15 * 86400000).toLocaleDateString('en-CA');
    const tooSmall = await asOwner(request(app).post('/api/reservations')).send({
      guestName: 'Big Group', guestPhone: '9822012345', tableId: 'T01', date, time: '20:00', partySize: 6,
    });
    expect(tooSmall.status).toBe(400);

    const resv = await request(app).post('/api/public/reservations').send({
      guestName: 'Seated Guest', guestPhone: '9822099999', date, time: '20:00', partySize: 2, tableId: 'T03',
    });
    expect(resv.status).toBe(201);
    const resvId = (await asOwner(request(app).get(`/api/reservations?date=${date}`))).body.reservations
      .find((r) => r.confirmationCode === resv.body.reservation.confirmationCode)._id;
    const seatRes = await asOwner(request(app).patch(`/api/reservations/${resvId}/status`)).send({ status: 'Seated' });
    expect(seatRes.status).toBe(200);
    const badCancel = await request(app)
      .patch(`/api/public/reservations/${resv.body.reservation.confirmationCode}/cancel`)
      .send({ guestPhone: '9822099999' });
    expect(badCancel.status).toBe(409);

    const badFeedback = await request(app).post('/api/feedback').send({ rating: 99 });
    expect(badFeedback.status).toBe(400);
  });

  test('Full Ecosystem E2E: QR (idempotent) -> KDS workflow -> Guest tracker & bill request -> Settle -> Reports -> Inventory/PO/Wastage/Expenses -> Audit & Backup -> Sync Queue -> Refresh Token', async () => {
    // 1. Idempotent QR order on T04
    const qrT04 = (await asOwner(request(app).get('/api/tables/T04/qr'))).body.qr.token;
    const idem = `idem-e2e-${Date.now()}`;
    const q1 = await request(app).post('/api/qr/order').send({
      tableId: 'T04', token: qrT04, idempotencyKey: idem,
      items: [{ name: 'Paneer Tikka', portion: 'Full', quantity: 2 }],
      location: inside, notes: 'Less oil',
    });
    expect(q1.status).toBe(201);
    const qDup = await request(app).post('/api/qr/order').send({
      tableId: 'T04', token: qrT04, idempotencyKey: idem,
      items: [{ name: 'Paneer Tikka', portion: 'Full', quantity: 2 }],
      location: inside,
    });
    expect(qDup.status).toBe(200);
    expect(qDup.body.duplicate).toBe(true);
    expect(qDup.body.order._id).toBe(q1.body.order._id);
    const ordId = q1.body.order._id;

    // 2. KDS sees ticket as 'new' -> accepted -> preparing -> urgent -> ready -> served
    const kdsList = await asCaptain(request(app).get('/api/kitchen/orders?status=active'));
    expect(kdsList.status).toBe(200);
    expect(kdsList.body.orders.some((o) => o._id === ordId && o.status === 'new')).toBe(true);

    expect((await asOwner(request(app).patch(`/api/kitchen/orders/${ordId}/status`)).send({ status: 'accepted' })).body.order.status).toBe('accepted');
    expect((await asOwner(request(app).patch(`/api/kitchen/orders/${ordId}/status`)).send({ status: 'preparing' })).body.order.status).toBe('preparing');
    expect((await asOwner(request(app).patch(`/api/kitchen/orders/${ordId}/priority`)).send({ priority: 'urgent' })).body.order.priority).toBe('urgent');
    expect((await asOwner(request(app).patch(`/api/kitchen/orders/${ordId}/status`)).send({ status: 'ready' })).body.order.status).toBe('ready');

    // Invalid jump rejected (e.g. ready -> accepted)
    expect((await asOwner(request(app).patch(`/api/kitchen/orders/${ordId}/status`)).send({ status: 'accepted' })).status).toBe(409);

    // 3. Customer tracks live order & requests bill via QR token
    const track = await request(app).get(`/api/qr/orders?table=T04&token=${encodeURIComponent(qrT04)}`);
    expect(track.status).toBe(200);
    expect(track.body.orders[0].status).toBe('ready');
    expect(track.body.billSummary.grandTotal).toBeGreaterThan(0);

    const reqBill = await request(app).post('/api/qr/request-bill').send({ tableId: 'T04', token: qrT04 });
    expect(reqBill.status).toBe(201);

    expect((await asOwner(request(app).patch(`/api/kitchen/orders/${ordId}/status`)).send({ status: 'served' })).body.order.status).toBe('served');

    // 4. Settle table & check real MongoDB reports + day-end close
    const settled = await asOwner(request(app).post('/api/tables/T04/settle')).send({ paymentType: 'UPI' });
    expect(settled.status).toBe(200);

    const overview = await asOwner(request(app).get('/api/reports/overview?range=today'));
    expect(overview.status).toBe(200);
    expect(overview.body.summary.totalRevenue).toBeGreaterThanOrEqual(504);
    expect(overview.body.topItems.some((i) => i.name === 'Paneer Tikka')).toBe(true);

    const gst = await asOwner(request(app).get('/api/reports/gst?range=today'));
    expect(gst.status).toBe(200);
    expect(gst.body.totals.totalGst).toBeGreaterThan(0);

    const closeRes = await asOwner(request(app).post('/api/reports/day-end/close')).send({ countedCash: 500, notes: 'Verified' });
    expect(closeRes.status).toBe(200);
    expect(closeRes.body.closing.closedBy).toBeTruthy();

    // 5. Inventory -> Wastage -> Supplier -> PO -> Receive PO -> Expense
    const inv = await asOwner(request(app).post('/api/inventory/items')).send({
      sku: 'TEST-TOM-01', name: 'Tomatoes', availableQty: 10, minStockLevel: 5, unit: 'kg', unitCost: 40,
    });
    expect(inv.status).toBe(201);
    const invId = inv.body.item._id;

    const waste = await asOwner(request(app).post(`/api/inventory/items/${invId}/move`)).send({ type: 'wastage', quantity: 2, reason: 'Spoiled' });
    expect(waste.status).toBe(200);
    expect(waste.body.item.availableQty).toBe(8);

    const sup = await asOwner(request(app).post('/api/inventory/suppliers')).send({ name: 'Fresh Farm', phone: '9822001234' });
    expect(sup.status).toBe(201);
    const po = await asOwner(request(app).post('/api/inventory/purchases')).send({
      supplierId: sup.body.supplier._id,
      supplierName: 'Fresh Farm',
      items: [{ inventoryItemId: invId, sku: 'TEST-TOM-01', name: 'Tomatoes', quantity: 5, unit: 'kg', unitCost: 42 }],
    });
    expect(po.status).toBe(201);
    const recv = await asOwner(request(app).post(`/api/inventory/purchases/${po.body.purchase._id}/receive`));
    expect(recv.status).toBe(200);
    const afterInv = (await asOwner(request(app).get('/api/inventory/items'))).body.items.find((x) => x.sku === 'TEST-TOM-01');
    expect(afterInv.availableQty).toBe(13);

    const exp = await asOwner(request(app).post('/api/inventory/expenses')).send({ title: 'Gas Cylinder', category: 'Utilities', amount: 1100, paymentMode: 'Cash' });
    expect(exp.status).toBe(201);

    // 6. Audit logs & Backup export (redacts secrets, blocked for captain)
    const audit = await asOwner(request(app).get('/api/audit-logs?limit=50'));
    expect(audit.status).toBe(200);
    expect(audit.body.logs.some((l) => l.action === 'kds.ready')).toBe(true);
    expect(audit.body.logs.some((l) => l.action === 'purchase.receive')).toBe(true);

    expect((await asCaptain(request(app).get('/api/backup/export'))).status).toBe(403);
    const bk = await asOwner(request(app).get('/api/backup/export'));
    expect(bk.status).toBe(200);
    expect(bk.body.data.tables.every((t) => !t.qrToken)).toBe(true);
    expect(bk.body.data.orders.length).toBeGreaterThanOrEqual(1);

    // 7. Refresh token rotation
    const login = await request(app).post('/api/auth/login').send({ username: 'owner', password: 'owner123' });
    expect(login.body.refreshToken).toBeTruthy();
    const rot = await request(app).post('/api/auth/refresh').send({ refreshToken: login.body.refreshToken });
    expect(rot.status).toBe(200);
    expect(rot.body.token).toBeTruthy();
    const reuse = await request(app).post('/api/auth/refresh').send({ refreshToken: login.body.refreshToken });
    expect(reuse.status).toBe(401);

    // 8. Cloud-to-local Sync Queue with duplicate prevention
    const s1 = await request(app).post('/api/sync/events').set('x-relay-key', 'jevan-print-relay-dev-only').send({
      eventId: 'sync-e2e-1', type: 'qr.order', payload: { tableId: 'T04' },
    });
    expect(s1.status).toBe(201);
    const sDup = await request(app).post('/api/sync/events').set('x-relay-key', 'jevan-print-relay-dev-only').send({
      eventId: 'sync-e2e-1', type: 'qr.order', payload: { tableId: 'T04' },
    });
    expect(sDup.body.duplicate).toBe(true);
    const ack = await request(app).post('/api/sync/sync-e2e-1/ack').set('x-relay-key', 'jevan-print-relay-dev-only').send({ success: true });
    expect(ack.body.event.status).toBe('acked');
  });

  test('NoSQL injection sanitizer strips operator keys from body and query', async () => {
    const res = await request(app).post('/api/auth/login').send({ username: { $gt: '' }, password: { $ne: '' } });
    expect(res.status).toBe(400);
  });
});

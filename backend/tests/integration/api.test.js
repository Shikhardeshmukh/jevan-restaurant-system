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
});

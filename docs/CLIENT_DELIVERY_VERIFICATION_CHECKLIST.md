# Client Delivery Verification Checklist — Jevan Restaurant System

Use this step-by-step checklist to verify every part of the system before handing it over to the client.

---

## 1. Environment & Database Checks

- [ ] **MongoDB Atlas cluster created** and IP Allowlist configured (`0.0.0.0/0` for Render/Railway/Vercel cloud, or server IP for VPS).
- [ ] `backend/.env` created from `backend/.env.example` with:
  - [ ] Live `MONGODB_URI`
  - [ ] Strong unique `JWT_SECRET`, `QR_SECRET`, and `PRINT_RELAY_KEY`
  - [ ] Exact **restaurant GPS coordinates** (`RESTAURANT_LAT`, `RESTAURANT_LNG` copied from Google Maps)
  - [ ] `GEOFENCE_RADIUS_METERS=300` and `GEOFENCE_ENABLED=true`
  - [ ] `QR_MENU_URL=https://qr-menu-ordering-app.vercel.app`
  - [ ] `ALLOWED_ORIGINS` includes all 5 live URLs:
    - `https://www.jevanrestaurant.in`
    - `https://jevanrestaurant.in`
    - `https://possbilling-jevan.vercel.app`
    - `https://captian-app.vercel.app`
    - `https://qr-menu-ordering-app.vercel.app`
    - `https://jevan-owner-dashboard.vercel.app`
- [ ] Default seeded passwords changed (`owner`, `manager`, `cashier`, `captain`) before go-live!
- [ ] Run `GET /api/health` -> verify `{ "status": "ok", "database": "connected", "geofenceRadiusMeters": 300 }`.

---

## 2. Automated Testing Check

Run inside `backend/`:

```bash
npm test
```

Verify ALL pass:
- [ ] `tests/unit/geofenceService.test.js` (0m allowed, ~222m allowed, ~333m blocked, ~667m blocked, GPS buffer cap, missing location rejected)
- [ ] `tests/unit/qrService.test.js` (signed HMAC table tokens, tamper detection, wrong-table rejection, real PNG/SVG QR generation)
- [ ] `tests/unit/billingAndPrinter.test.js` (CGST 2.5% + SGST 2.5%, discount before tax, 80mm 48-col ESC/POS Bill & KOT buffers + cut/beep bytes)
- [ ] `tests/integration/api.test.js` (Auth + portal RBAC, Menu, Table QR, **300m geofence enforcement**, tampered price rejection, **Website Booking + double-booking 409**, Captain -> POS Bill -> Settle -> CashFlow -> Relay print jobs!)

---

## 3. Functional End-to-End Verification (Live Test Console)

Open **`http://localhost:5000/test-console`** (or `https://<your-deployed-api>/test-console`):

1. **Auth & Roles**
   - [ ] Sign in as `owner` / `owner123` -> JWT issued, green badge shown.
   - [ ] Try signing in as `manager` on `outlets` portal -> blocked with HTTP `403`.
2. **Table-Wise QR Codes & Standees**
   - [ ] Select `T01` -> click **Generate QR** -> real scannable maroon QR PNG appears.
   - [ ] Scan the QR with a real smartphone camera -> opens QR Menu showing **`Table T01`**.
   - [ ] Click **Standee** -> clean printable table tent opens with `TABLE T01` and `Geofence Active (300m radius)`.
   - [ ] Repeat spot-check for `T05` and `T12`.
3. **300m Geofencing Enforcement**
   - [ ] Click **Test INSIDE (0m)** -> `allowed: true`.
   - [ ] Click **Test INSIDE (~220m)** -> `allowed: true`.
   - [ ] Click **Test OUTSIDE (~660m)** -> **HTTP `403` `OUTSIDE_GEOFENCE`**!
   - [ ] Open the real QR Menu on a phone *outside* 300m of the restaurant -> placing an order is blocked with exact distance message.
   - [ ] Stand *inside* the restaurant (within 300m) -> order succeeds and creates a real `KOT-xxxx` in MongoDB!
4. **Website Table Booking (`jevanrestaurant.in`)**
   - [ ] Open **`http://localhost:5000/booking`**.
   - [ ] Select date, party size (`4 Guests`), zone (`AC`), pick a time slot -> submit booking.
   - [ ] Verify confirmation code `JEV-XXXX` is shown AND the booking appears in **POS Billing** & **Owner Dashboard**.
   - [ ] Try booking the same table/date/time again -> rejected (`409 Conflict` / slot count decremented).
5. **Captain App -> Kitchen -> POS Billing -> Settlement -> Owner Dashboard**
   - [ ] Log in to Captain App (`captain@jevan.com` / `captain123`).
   - [ ] Pick `T03`, add items, click **Send Order** -> real `KOT-xxxx` created & appears in MongoDB.
   - [ ] In QR Menu, tap **Call Waiter** -> appears live in Captain App notifications!
   - [ ] Mark KOT **Ready** in Captain App.
   - [ ] In POS Billing -> open table -> **Print Bill** -> verify `CGST 2.5%`, `SGST 2.5%`, Grand Total, Bill No.
   - [ ] Settle payment (`UPI` / `Cash` / `Card`) -> table resets to `blank` & CashFlow entry logged.
   - [ ] Open Owner Dashboard -> verify Today's Revenue & Completed Orders incremented correctly!
6. **80mm IP Thermal Printing (Bills & KOT)**
   - [ ] Preview both **80mm Customer GST Bill** and **80mm Kitchen KOT Ticket** in Test Console (48 chars/line, aligned cleanly).
   - [ ] Follow `THERMAL_PRINTER_IP_SETUP_GUIDE.md` -> run **Test Billing IP** & **Test Kitchen IP**.
   - [ ] Confirm **physical paper prints**, **buzzer beeps** on KOT, and **auto-cutter cuts cleanly**.

---

## 4. Production Deployment Checklist

- [ ] Deploy `backend/` to **Render** (using `backend/render.yaml`), **Railway**, or a VPS with HTTPS.
- [ ] Copy the live backend HTTPS URL (e.g., `https://jevan-restaurant-backend.onrender.com`).
- [ ] Set `VITE_API_URL=https://jevan-restaurant-backend.onrender.com` in **Vercel Environment Variables** for all 4 apps:
  - `possbilling-jevan`
  - `captian-app`
  - `qr-menu-ordering-app`
  - `jevan-owner-dashboard`
- [ ] Redeploy all 4 Vercel apps.
- [ ] Embed the booking widget on `https://www.jevanrestaurant.in/` (see `docs/WEBSITE_BOOKING_INTEGRATION.md`).
- [ ] Install & start `npm run relay` on the restaurant billing PC (auto-start on Windows boot) if backend is cloud-hosted.
- [ ] Set **MongoDB Atlas automated backups** (or scheduled `mongodump`) for daily safety.

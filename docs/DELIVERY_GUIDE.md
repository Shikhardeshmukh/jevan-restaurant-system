# Jevan Restaurant System — Setup, Printing and Handover Guide

This guide replaces the older documents in this folder where they differ.

## 1. Read first: what is and is not live

| Area | State |
|---|---|
| POS: sign-in, menu, table order, KOT, combined bill, settle, move table, add / delete table, reservations, alerts, item on/off, add menu item | Saves to MongoDB |
| Captain app: menu, orders, KOT, bill request, waiter calls | Saves to MongoDB |
| QR menu: order, call waiter (table token + geofence) | Saves to MongoDB |
| Website table booking | Saves to MongoDB |
| Owner dashboard: sign-in, summary figures, table QR | Uses the backend |
| Owner dashboard: inventory, store, purchase, permissions, most reports | **Sample data only** |
| POS: reports, day-end, delivery / pick-up channels, menu categories / edit / delete, tax and discount rules, floors, hold orders, KDS status | **Sample data or this screen only** |
| Captain app: history and some starting content | **Sample data until the first sync** |

Do not promise the client the rows marked sample data. Either hide them or quote them as a next phase.

Other limits:
- Payments are recorded, not collected (no payment gateway). No SMS / WhatsApp e-bill.
- Printers print English characters only. Marathi text is skipped on paper.
- GPS can be faked by a determined person and is weak indoors. Keep captains watching QR orders.
- A table's QR code stays the same, so a photo of it works for anyone inside the radius.
- Run one backend instance only.
- The bill prints the UPI ID as text, not a UPI QR code.
- GST 5% is assumed on the POS screen preview. Ask your accountant to confirm the rate and invoice format.

## 2. What you need
- Node.js 20 or newer on the server PC
- MongoDB: MongoDB Atlas (cloud) or MongoDB Community Server installed on the billing PC
- Two network thermal printers (Ethernet or Wi-Fi, ESC/POS, port 9100). A USB-only printer will not work by IP.
- A router where you can reserve fixed IP addresses
- HTTPS for the QR menu. Phones refuse to share GPS on a plain `http://` page.

## 3. Install and connect MongoDB

```
cd backend
npm install
copy .env.example .env        (Linux / Mac: cp)
node scripts/generate-secrets.js
```

Put these in `backend/.env`:

```
NODE_ENV=production
MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster.../jevan_restaurant     (or mongodb://127.0.0.1:27017/jevan_restaurant)
JWT_SECRET= / QR_SECRET= / PRINT_RELAY_KEY=     (from generate-secrets)
SEED_OWNER_PASSWORD= / SEED_MANAGER_PASSWORD= / SEED_CASHIER_PASSWORD= / SEED_CAPTAIN_PASSWORD=
QR_MENU_URL=https://your-qr-menu-address
ALLOWED_ORIGINS=https://pos...,https://captain...,https://qr...,https://owner...,https://www.jevanrestaurant.in
RESTAURANT_LAT= / RESTAURANT_LNG=     (Google Maps: right-click your entrance)
TZ=Asia/Kolkata
```

Use a **new, empty database** for the client. Start with `npm start`, then open `/api/health`: it must show `"database":"connected"`.
In Atlas, create a database user, add the server's IP under Network Access, and turn on backups.
With a local MongoDB, schedule `mongodump` daily and copy it off the PC.

Real restaurant details (the built-in GSTIN, FSSAI, address and UPI ID are **placeholders**):

```
node scripts/configure.js --name "Your Restaurant" --address "..." --phone "..." --gstin YOURGSTIN --fssai YOURFSSAI
node scripts/configure.js --lat 18.5204 --lng 73.8567 --radius 100
```

Set the UPI ID and bill footer with `node scripts/configure.js --upi name@bank --footer "Thank you, visit again"`.
The first start creates sample menu items and 12 tables. Replace them with the real menu and tables
(MongoDB Compass, or `POST /api/menu` and `POST /api/tables`) before going live.

## 4. Frontends

In each app folder set `VITE_API_URL=https://your-backend-address` in `.env`, then `npm install` and `npm run build`.
Deploy each `dist` folder (Vercel, Netlify or Nginx). Add each address to `ALLOWED_ORIGINS` and restart the backend.
The old Vercel links in the README run the old code until you redeploy them.

## 5. Table QR codes and geofence

1. Set `QR_MENU_URL` (or `--qr-menu-url`) to the deployed QR menu **before printing**.
2. Set latitude, longitude and radius (section 3). Start at 100 m; raise it if real guests are blocked.
3. `node scripts/export-qr.js` writes one standee per table to `backend/qr-standees/`. Open and print each.
4. Changing `QR_SECRET` or the QR menu address means reprinting all of them.

## 6. Printing bills and KOT by IP address

### A. Find each printer's IP
Switch the printer off. Hold FEED while switching it on. A self-test slip prints with the IP
(some models differ: check the manual).

### B. Fix the IP
In the router's DHCP reservation page, reserve `192.168.1.100` for billing and `192.168.1.101` for kitchen
(use your router's range), then restart the printers. Alternatively set a static IP in the printer's web page.

### C. Test the connection (from a PC on the same network)
```
Test-NetConnection 192.168.1.100 -Port 9100        (Windows PowerShell)
```
`TcpTestSucceeded : True` is required. Guest Wi-Fi / AP isolation must be off for this network.

### D. Choose the mode

**Backend on a PC inside the restaurant** (simplest):
```
node scripts/configure.js --mode direct-tcp --billing-ip 192.168.1.100 --kitchen-ip 192.168.1.101
```

**Backend in the cloud:**
```
node scripts/configure.js --mode relay-queue --billing-ip 192.168.1.100 --kitchen-ip 192.168.1.101
```
On a restaurant PC that stays on, set `API_URL` and `PRINT_RELAY_KEY` in `backend/.env`, then run `npm run relay`.
Make it start with Windows (Task Scheduler, "At startup"). No port forwarding is needed.

Saved settings live in MongoDB, so editing the printer lines in `.env` later has no effect. Use the command above or POS Settings.

### E. Print
- POS **KOT** or **Save** sends new items to the kitchen printer.
- Captain and QR orders print in the kitchen automatically.
- POS bill screen, **IP print**, prints the combined table bill. Use this, not the browser Print button, so the bill gets its number.
- If a job fails it is kept in `GET /api/print/jobs`; retry with `POST /api/print/jobs/:id/retry` (direct mode).

A "POS billing machine" with a built-in printer and no network port cannot be reached by IP. Open the POS
in its browser and use the browser Print button, or send its model number to check.

| Problem | Likely cause |
|---|---|
| `ECONNREFUSED` | Printer not listening on 9100 (enable RAW / JetDirect) |
| Timeout | Wrong IP, printer off, different network or AP isolation |
| Jobs stay `queued` | Relay not running or wrong `PRINT_RELAY_KEY` |
| Jobs show `previewed` | Mode is still `preview-only` |
| Columns wrap | 58 mm paper: set the printer's paper width to 58mm |
| No beep or cut | Model does not support the command |

## 7. Website booking
Easiest: `<iframe src="https://your-backend/booking" width="100%" height="900" style="border:0"></iframe>`
For your own form, call `GET /api/public/availability?date=&partySize=` then `POST /api/public/reservations`
(see `WEBSITE_BOOKING_INTEGRATION.md`). Staff see bookings in the POS reservation list.

## 8. Automated tests
```
cd backend
npm run test:unit
npm run test:integration      (downloads a temporary MongoDB the first time; needs internet)
```
All must pass before delivery. There are no automated tests for the frontend screens.

## 9. Handover checklist (tick each on the real hardware)

- [ ] `npm test` fully passes, and all four apps `npm run build` without errors
- [ ] `/api/health` shows the database connected
- [ ] Demo passwords fail (`owner / owner123` must be rejected)
- [ ] `/test-console` returns 404 in production
- [ ] POS asks for sign-in; menu and prices are the real ones
- [ ] Add 2 items on a table, press KOT: kitchen prints once; refresh the browser and the items remain
- [ ] Add 1 more: kitchen prints only the new item
- [ ] Captain cannot cancel an ordered item; cashier can
- [ ] IP print: bill shows real name, GSTIN, FSSAI, correct tax and total
- [ ] Settle in Cash: table turns blank; amount appears in the owner summary
- [ ] Repeat with a discount, with Due payment, and with a moved table
- [ ] Scan a table QR inside the restaurant: order reaches kitchen and POS
- [ ] Same QR from home (or 500 m away): order refused
- [ ] Menu opened without scanning: order refused
- [ ] Website booking appears in POS; same table 30 minutes later is refused
- [ ] Turn a printer off, order, turn it on: you know how the ticket is recovered
- [ ] Two devices order on the same table at once: both orders are on the bill
- [ ] Restart the server PC: backend, relay and MongoDB start by themselves
- [ ] Take a database backup and restore it once
- [ ] One full trial service with staff before going live

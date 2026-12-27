# Deployment & Sharing Guide — Jevan Restaurant System

Everything in this repository is packaged as a **single shareable monorepo** with clean Git history, Docker support, Render deployment blueprint, Vercel SPA configs, and one-click Windows launchers.

---

## 1. Share This Project With a Client or Teammate

### Option A: Share the Clean ZIP File
- Send `jevan-restaurant-system-shareable.zip` (excludes `node_modules/` and `.env` secrets).
- Recipient unzips it and double-clicks **`START_JEVAN.bat`** (Windows) or runs:
  ```bash
  npm --prefix backend install
  npm run start:demo
  ```

### Option B: Push to GitHub
```bash
git remote add origin https://github.com/<your-username>/jevan-restaurant-system.git
git branch -M main
git push -u origin main
```

---

## 2. Deploy the Backend to Production

### Option A: Render (Easiest — Free/Starter HTTPS URL)
1. Push this repo to GitHub.
2. On [render.com](https://render.com) -> **New -> Blueprint** -> select the repo (`backend/render.yaml` is already configured!).
3. Run `npm run generate:secrets` locally or let Render auto-generate `JWT_SECRET`, `QR_SECRET`, and `PRINT_RELAY_KEY`.
4. Set `MONGODB_URI` to your **MongoDB Atlas** URI, plus your exact `RESTAURANT_LAT` and `RESTAURANT_LNG` from Google Maps.
5. Verify: `https://YOUR-BACKEND.onrender.com/api/health` returns `"database": "connected"`.

### Option B: Docker Compose (Any VPS / On-Premise Server)
```bash
# Copy & fill secrets in .env at repo root (optional for local test)
docker compose up -d --build
```
This starts **both MongoDB 7 and the Node.js Backend** with persistent storage and healthchecks on port `5000`.

---

## 3. Deploy All 4 Frontends on Vercel

Every app already includes `vercel.json` for SPA routing. In Vercel, set **Root Directory** and add **Environment Variable** `VITE_API_URL=https://YOUR-BACKEND.onrender.com`:

| App | Root Directory | Live Domain |
|---|---|---|
| QR Menu Ordering | `apps/qr-menu/jevan-qr-menu` | `qr-menu-ordering-app.vercel.app` |
| Captain App | `apps/captain-app/jevan-captain-app` | `captian-app.vercel.app` |
| POS Billing | `apps/pos-billing/pos billing ui` | `possbilling-jevan.vercel.app` |
| Owner Dashboard | `apps/owner-dashboard/owner dashboard final` | `jevan-owner-dashboard.vercel.app` |

---

## 4. Connect `jevanrestaurant.in` Table Booking & 80mm Printers

- **Website Table Booking:** See [WEBSITE_BOOKING_INTEGRATION.md](WEBSITE_BOOKING_INTEGRATION.md).
- **80mm IP Thermal Printers (Bills & KOT):** See [THERMAL_PRINTER_IP_SETUP_GUIDE.md](THERMAL_PRINTER_IP_SETUP_GUIDE.md) and double-click **`START_PRINT_RELAY.bat`** on the restaurant billing PC when hosting the backend on the cloud.
- **Final Client Sign-Off:** See [CLIENT_DELIVERY_VERIFICATION_CHECKLIST.md](CLIENT_DELIVERY_VERIFICATION_CHECKLIST.md).

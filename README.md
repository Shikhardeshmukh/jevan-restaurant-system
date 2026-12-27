# Jevan Restaurant Management System

Unified full-stack restaurant platform connecting all **5 Jevan frontends** to a single **Node.js + Express + MongoDB + Socket.IO** backend.

> **Start here: [docs/DELIVERY_GUIDE.md](docs/DELIVERY_GUIDE.md)** — current setup, printing and handover steps, and which screens still use sample data.

## Included Modules

| Path | Purpose | Live URL |
|---|---|---|
| `backend/` | Express + MongoDB + Socket.IO API, QR generator, **300m geofencing**, Table Booking, **80mm ESC/POS IP printing**, test console | Deploy to Render / Railway / VPS |
| `backend/print-relay/` | Lightweight local LAN print bridge for cloud deployments | Run on restaurant Billing PC |
| `apps/pos-billing/` | POS Billing & Table Management UI | https://possbilling-jevan.vercel.app/ |
| `apps/captain-app/` | Captain / Waiter Ordering & Floor Alerts App | https://captian-app.vercel.app/ |
| `apps/qr-menu/` | Guest Table QR Menu (with **300m GPS geofence**) | https://qr-menu-ordering-app.vercel.app/ |
| `apps/owner-dashboard/` | Owner Analytics, QR Generator & Store Dashboard | https://jevan-owner-dashboard.vercel.app/ |
| `website-booking/` | Embeddable reservation widget for the main website | https://www.jevanrestaurant.in/ |
| `docs/` | **Client Delivery Verification Checklist**, **80mm Thermal Printer IP Guide**, **Website Booking Guide** | — |

## Quick Start (Local)

```powershell
cd backend
copy .env.example .env
# Edit .env with your MongoDB Atlas URI and restaurant GPS coordinates
npm install
npm start
```

Open these links once the server starts:
- **Interactive Test & Verification Console:** http://localhost:5000/test-console
- **Website Table Booking Widget:** http://localhost:5000/booking
- **API Health Check:** http://localhost:5000/api/health

### Seeded Staff Logins (Change before production!)
- **Owner:** `owner` / `owner123` (or `riya@jevanpos.in`)
- **Store Manager:** `manager` / `manager123`
- **Cashier (POS):** `cashier` / `cashier123`
- **Captain:** `captain` / `captain123` (or `captain@jevan.com`)

## Running Automated Tests

```powershell
cd backend
npm test
```

## Guides
- [Client Delivery Verification Checklist](docs/CLIENT_DELIVERY_VERIFICATION_CHECKLIST.md)
- [Complete 80mm Thermal Printer IP Setup Guide (Bills & KOT)](docs/THERMAL_PRINTER_IP_SETUP_GUIDE.md)
- [Website Table Booking Integration (`jevanrestaurant.in`)](docs/WEBSITE_BOOKING_INTEGRATION.md)

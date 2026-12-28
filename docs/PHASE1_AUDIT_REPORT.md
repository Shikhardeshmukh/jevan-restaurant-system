# Jevan Restaurant Management Ecosystem — Phase 1 Complete Audit Report

**Date:** 2026-12-28
**Repo:** `/home/antigravity/jevan-restaurant-system` (GitHub: `Shikhardeshmukh/jevan-restaurant-system`)
**Attached Archive Check:** Identical SHA-256 (`8b2ed9299e2b7b97e28310c8ca7f50cc38be49985c8947d8315f9fe519960060`) to original uploaded zip; building forward from our already-hardened baseline commit `82cdd82`.
**Toolchain Verified:** Node.js `v22.23.5`, npm `12.2.2`, OpenJDK `21.0.13`, Gradle, Android SDK at `/opt/android-sdk`.

---

## 1. Module-by-Module Current State

| Module | Path | Backend Wired | Mock / Static | Key Gaps Found |
|---|---|---|---|---|
| **Owner Dashboard** | `apps/owner-dashboard/owner dashboard final/` | ~2% (Login, top sync banner on `Dashboard`, Table QR SVG fetch) | ~98% (`dashboardData.ts` 1,908L, `outletOperationsData.ts` 3,195L, `jevanStoreData.ts` 669L, `verificationData.ts` 319L, 5 fake async services ~6,386L) | Demo creds quick-fill in `LoginPage.tsx`; `handleLogout` doesn't clear JWT; no `/api/auth/me` check; no 401 handler; stale Supabase banners; MP (`23...`) vs Pune (`27...`) mismatch; 3 dead unused pages; no Socket.IO. |
| **POS Billing** | `apps/pos-billing/pos billing ui/` | ~45% (Auth, live menu, 5s table/resv/alert poll, save KOT, print, settle, QR, item toggle, menu create, `SettingsModal`) | ~55% (KDS, Live View, Orders, Day-End, Customers, Cash Flow, Withdrawals, Taxes, Discounts, Due Payments, Feedback, Shortcuts, User Profiles, `SettingsPage`) | `handleLogout` doesn't clear JWT; `Header` Logout & Store buttons unwired; hardcoded badges (`14`, `2`, `1`); `handleRefresh` fake spinner; `SettingsModal` hooks-after-return crash; `SidebarDrawer` hardcodes `Riya Sharma`; 2 `tsc` errors; no Socket.IO. |
| **Captain App** | `apps/captain-app/jevan-captain-app/` | ~50% (Menu boot, Login, 5s table/order/waiter-call poll, create order, status patch, bill print) | Billing history (`B-2081`/`B-2080`/`B-2077`), fallback menu/tables, hardcoded `"Amit Sharma"`, `"#JEV-CAPT-042"` | Prefilled `captain@jevan.com` / `captain123`; `handleLogin` ignores user object; `dismissNotice` local-only (reappears on poll); `categoryCounts` stale after live menu load; no Socket.IO; no Capacitor Android project yet; missing `safe-area-inset-top`. |
| **QR Menu** | `apps/qr-menu/jevan-qr-menu/` | ~55% (Menu fetch, QR context, place order w/ geofence, call waiter) | Fallback menu (10 Unsplash dishes), hardcoded `"Table 08"` strings | No live order tracking / status stepper; no itemized bill preview / GST breakdown; `Ring Again` & `Cancel Call` local-only; `cartLines` missing `liveMenu` dep; defaults table to `'T08'`; no QR validation banner on load; no idempotency key; no Socket.IO. |
| **Kitchen Display (KDS)** | **MISSING** | None | Inline mocks inside POS/Owner only | Must create standalone `apps/kitchen-display/`. |
| **Backend API** | `backend/` | Express + Mongoose + Socket.IO + Helmet + Rate Limit + ESC/POS | `seedData.js` seeds sample menu/tables/demo users | Missing `Restaurant` multi-tenant isolation (`restaurantId`), refresh token rotation, account lockout, `AuditLog`, `KitchenStation`, `Inventory`/`Supplier`/`Purchase`/`Expense`/`StockMovement`, `Reports` aggregations, `SyncEvent` queue, `Backup` export, `POST /api/auth/setup` clean first-run wizard, QR order tracking/bill/cancel endpoints, NoSQL injection sanitizer, structured logging. |
| **Print Relay** | `backend/print-relay/relay.js` | Hardened TCP:9100 relay with atomic claim | None | Ready; needs Windows lifecycle integration. |
| **Website Booking** | `backend/public/booking.html`, `website-booking/embed-snippet.html` | Hardened public availability/book/lookup/cancel + CSP `frame-ancestors` | None | Ready to embed on `jevanrestaurant.in`. |
| **Windows Installer & Ops** | Root `.bat` files | Basic `START_JEVAN.bat`, `START_PRINT_RELAY.bat`, `CONNECT_ATLAS.bat` | None | Missing `INSTALL.bat`, `START.bat`, `STOP.bat`, `UPDATE.bat`, `BACKUP.bat`, `RESTORE.bat`, `HEALTH-CHECK.bat`, interactive `setup-wizard.js`. |

---

## 2. Security & Reliability Gaps To Close
1. **Auth:** Add refresh token rotation + revocation (`RefreshSession`), account lockout after repeated failed logins, one-time `POST /api/auth/setup` (no hardcoded passwords in production), roles `owner`, `admin`, `manager`, `store-manager`, `cashier`, `captain`, `kitchen`.
2. **Tenant Isolation:** Add `restaurantId` across all operational collections & enforce it on all authenticated queries.
3. **API Safety:** Add NoSQL injection sanitizer, structured JSON logger with redaction, idempotency keys on `orders` / `qr/order` / `settle`.
4. **Demo Data Removal:** Remove prefilled credentials & quick-fill demo buttons from Captain `LoginPage.jsx` and Owner `LoginPage.tsx`. Replace fake KPIs/reports/tables/history with real backend calls + clean empty states. Keep `seedData.js` strictly gated for tests/explicit dev use; add clean `initProduction.js` for real installs.
5. **Realtime Ecosystem:** Install `socket.io-client` across Owner Dashboard, POS Billing, Captain App, and the new standalone Kitchen Display System (`apps/kitchen-display/`), sharing a single authenticated event contract (`order:new`, `order:updated`, `kds:ready`, `table:updated`, `waiter:call`, `waiter:updated`, `reservation:new`, `reservation:updated`, `inventory:updated`, `print:job`).

---

## 3. Execution Roadmap
1. **Phase 2 / 11 / 12:** Backend multi-tenant models, security middleware, refresh sessions, audit logs, KDS/Inventory/Reports/Backup/Sync/QR-tracking APIs, clean production init.
2. **Phase 6:** Build standalone `apps/kitchen-display/` (real-time touch KDS with Socket.IO, timers, stations, priority, reject-with-reason, sound alerts, history).
3. **Phase 5:** Upgrade Captain App (real user profile, Socket.IO ready alerts, real billing history, waiter-call resolve, no demo creds) + **Capacitor Android** project & Gradle APK build + signed release workflow.
4. **Phase 7:** Upgrade QR Menu (strict token validation, idempotency key, live order tracker stepper, running GST bill view, real bill request & cancel/re-ring waiter call).
5. **Phase 3:** Wire Owner Dashboard core modules to real MongoDB APIs (Login/logout/401 fix, real KPIs/charts/GST/daily/weekly/monthly reports, staff CRUD, inventory/suppliers/purchases/expenses/wastage, audit logs, backup export, restaurant profile/settings, real QR codes).
6. **Phase 4:** Fix POS Billing bugs (`handleLogout`, `SettingsModal` hooks, Header buttons/badges, `handleRefresh`, real `SidebarDrawer` user, `tsc` fixes) + wire Socket.IO, real `OrdersPage`, `DayEndSummaryPage`, `ReportsModal`, `MenuManagementPage` edits.
7. **Phase 9 / 13:** Add outbound cloud-to-local `sync-agent.js` + complete Windows installer/ops scripts (`INSTALL.bat`, `START.bat`, `STOP.bat`, `UPDATE.bat`, `BACKUP.bat`, `RESTORE.bat`, `HEALTH-CHECK.bat`, `setup-wizard.js`).
8. **Phase 14 / 17:** Comprehensive automated unit + E2E integration tests, clean builds of all 5 apps + Android APK, push to GitHub, and write final Honest Production-Readiness & Test Report.

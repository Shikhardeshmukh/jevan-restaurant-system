# Jevan Captain App — UI Prototype

A responsive React + Vite prototype for Jevan restaurant staff. It is designed for Android-sized screens and includes five pages:
- Tables dashboard (home screen)
- Menu and order builder
- Order status / KOT view
- Billing history
- Captain profile

## Run locally
1. Install Node.js 18 or newer.
2. Extract this folder.
3. Open a terminal in the project folder.
4. Run `npm install`
5. Run `npm run dev`
6. Open the local URL shown by Vite. To test on your Android phone, keep your computer and phone on the same Wi-Fi and run `npm run dev -- --host 0.0.0.0`.

## Prototype notes
- Orders, KOT statuses, and billing are demo data held in React state. They are not sent to a real kitchen or POS.
- The menu uses emoji illustrations as placeholders; replace these with approved Jevan dish photography before production.
- The provided Jevan logo is in `public/jevan-logo.png`.
- Brand colors are extracted from the supplied screen reference: burgundy, warm ivory, charcoal, with green/yellow/red status colors.
- For production, connect authentication, menu and table data, KDS updates, and billing/POS APIs to a backend.

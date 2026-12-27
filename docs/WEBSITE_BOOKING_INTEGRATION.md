# Connecting Table Booking to `https://www.jevanrestaurant.in/`

Your backend already exposes public, rate-limited table booking APIs with **real-time table availability**, **automatic table assignment**, **double-booking prevention**, and **instant POS / Owner Dashboard alerts**.

---

## Option 1: Fastest — Embed the Ready-Made Booking Widget (`<iframe>`)

Paste this snippet on your **Book a Table / Reservations** page on `jevanrestaurant.in`:

```html
<iframe
  src="https://YOUR-BACKEND-DOMAIN.onrender.com/booking?api=https://YOUR-BACKEND-DOMAIN.onrender.com"
  title="Book a Table — Jevan Family Restaurant"
  style="width:100%; max-width:560px; height:640px; border:none; border-radius:20px; display:block; margin:0 auto;"
  loading="lazy"
></iframe>
```

*(Replace `YOUR-BACKEND-DOMAIN.onrender.com` with your live deployed backend URL.)*

---

## Option 2: Connect Your Existing Custom Form on `jevanrestaurant.in`

If your website already has its own reservation form, call these 3 endpoints directly:

### 1. Check Live Available Time Slots
```js
const res = await fetch(
  `https://YOUR-BACKEND-DOMAIN.onrender.com/api/public/availability?date=2026-12-25&partySize=4&zone=AC`
);
const { slots } = await res.json();
// slots => [{ time: "19:30", available: true, freeTables: 4 }, ...]
```

### 2. Confirm a Table Booking
```js
const res = await fetch('https://YOUR-BACKEND-DOMAIN.onrender.com/api/public/reservations', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    guestName: 'Priya Deshmukh',
    guestPhone: '+91 98220 00000',
    guestEmail: 'priya@example.com',
    date: '2026-12-25',
    time: '20:00',
    partySize: 4,
    floorZone: 'AC', // "Any" | "AC" | "Garden" | "Non-AC"
    notes: 'Window table if available',
    source: 'Website',
  }),
});
const data = await res.json();
// data.reservation.confirmationCode => "JEV-A4821"
// data.reservation.tableId => "T02"
```

### 3. Look Up or Cancel a Booking
- **Check Status:** `GET /api/public/reservations/JEV-A4821`
- **Cancel Booking:** `PATCH /api/public/reservations/JEV-A4821/cancel` with `{ "guestPhone": "9822000000" }`

> **What happens automatically inside the restaurant software?**
> As soon as a guest books on `jevanrestaurant.in`, the reservation is saved in MongoDB, creates a system alert, and broadcasts a live `reservation:new` Socket.IO event to **POS Billing** and **Owner Dashboard**.

## Current rules (replaces anything above that differs)

- Looking up a booking needs the phone number: `GET /api/public/reservations/:code?phone=9822011111`.
- Bookings must be a listed time slot, not in the past, at most 60 days ahead, with a 10 digit phone.
- One table cannot be booked twice within the dining duration (90 minutes by default).
- The website's address must be listed in `ALLOWED_ORIGINS`.

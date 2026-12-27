// Pure booking rules. Times are restaurant local time (process TZ, default Asia/Kolkata).
const TIME_SLOTS = [
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
  '18:30', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30', '22:00',
];

const pad = (n) => String(n).padStart(2, '0');
const localDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const minutes = (hhmm) => { const [h, m] = String(hhmm).split(':').map(Number); return h * 60 + m; };

/** Two sittings on one table clash if they start closer together than the dining duration. */
const overlaps = (a, b, duration = 90) => Math.abs(minutes(a) - minutes(b)) < duration;

const bookedTableIds = (reservations, time, duration) =>
  new Set(reservations.filter((r) => overlaps(r.time, time, duration)).map((r) => r.tableId));

/** Returns an error message, or null when the request is acceptable. */
function validateBooking({ date, time, partySize, guestPhone }, now = new Date(), maxDaysAhead = 60) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date))) return 'Please choose a valid date.';
  const when = new Date(`${date}T00:00:00`);
  if (Number.isNaN(when.getTime()) || localDate(when) !== date) return 'Please choose a valid date.';
  if (date < localDate(now)) return 'That date has already passed.';
  const last = new Date(now);
  last.setDate(last.getDate() + maxDaysAhead);
  if (date > localDate(last)) return `Bookings open ${maxDaysAhead} days in advance.`;
  if (!TIME_SLOTS.includes(time)) return 'Please choose one of the listed time slots.';
  if (date === localDate(now) && minutes(time) <= now.getHours() * 60 + now.getMinutes()) return 'That time has already passed.';
  if (!Number.isInteger(Number(partySize)) || partySize < 1 || partySize > 30) return 'Guests must be between 1 and 30.';
  if (String(guestPhone || '').replace(/\D/g, '').length < 10) return 'Please enter a 10 digit phone number.';
  return null;
}

module.exports = { TIME_SLOTS, localDate, overlaps, bookedTableIds, validateBooking };

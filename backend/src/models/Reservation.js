const mongoose = require('mongoose');

const reservationSchema = new mongoose.Schema(
  {
    confirmationCode: { type: String, required: true, unique: true, uppercase: true },
    guestName: { type: String, required: true, trim: true },
    guestPhone: { type: String, required: true, trim: true },
    guestEmail: { type: String, default: '', trim: true, lowercase: true },
    tableId: { type: String, default: '' },
    floorZone: { type: String, default: 'Any' },
    partySize: { type: Number, required: true, min: 1, max: 30 },
    date: { type: String, required: true, index: true }, // YYYY-MM-DD
    time: { type: String, required: true }, // HH:MM (24h or display)
    occasion: { type: String, default: '' },
    advanceAmount: { type: Number, default: 0 },
    source: {
      type: String,
      enum: ['Website', 'Walk-in', 'Phone', 'POS', 'WhatsApp', 'Zomato'],
      default: 'Website',
    },
    notes: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Seated', 'Completed', 'Cancelled', 'No-Show'],
      default: 'Confirmed',
      index: true,
    },
    seatedAt: { type: Date },
    cancelledAt: { type: Date },
    cancelReason: { type: String, default: '' },
  },
  { timestamps: true }
);

reservationSchema.index({ date: 1, time: 1, tableId: 1 });

module.exports = mongoose.model('Reservation', reservationSchema);

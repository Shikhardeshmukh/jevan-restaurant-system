const mongoose = require('mongoose');

const syncEventSchema = new mongoose.Schema(
  {
    restaurantId: { type: String, default: 'default', index: true },
    eventId: { type: String, required: true, unique: true },
    type: { type: String, required: true, index: true },
    payload: { type: mongoose.Schema.Types.Mixed, required: true },
    status: { type: String, enum: ['pending', 'delivered', 'acked', 'failed'], default: 'pending', index: true },
    attempts: { type: Number, default: 0 },
    lastError: { type: String, default: '' },
    deliveredAt: { type: Date, default: null },
    ackedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

syncEventSchema.index({ restaurantId: 1, status: 1, createdAt: 1 });

module.exports = mongoose.model('SyncEvent', syncEventSchema);

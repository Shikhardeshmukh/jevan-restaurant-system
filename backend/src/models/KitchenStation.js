const mongoose = require('mongoose');

const kitchenStationSchema = new mongoose.Schema(
  {
    restaurantId: { type: String, default: 'default', index: true },
    code: { type: String, required: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true },
    categories: { type: [String], default: [] },
    active: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

kitchenStationSchema.index({ restaurantId: 1, code: 1 }, { unique: true });

module.exports = mongoose.model('KitchenStation', kitchenStationSchema);

const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema(
  {
    restaurantId: { type: String, required: true, unique: true, default: 'default', trim: true },
    name: { type: String, default: '' },
    englishName: { type: String, default: 'Jevan Restaurant' },
    tagline: { type: String, default: '' },
    address: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    websiteUrl: { type: String, default: '' },
    gstin: { type: String, default: '' },
    fssai: { type: String, default: '' },
    upiId: { type: String, default: '' },
    isConfigured: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Restaurant', restaurantSchema);

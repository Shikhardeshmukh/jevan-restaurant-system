const mongoose = require('mongoose');

const variationSchema = new mongoose.Schema(
  {
    id: String,
    name: String,
    price: Number,
  },
  { _id: false }
);

const addonSchema = new mongoose.Schema(
  {
    id: String,
    name: String,
    price: Number,
  },
  { _id: false }
);

const menuItemSchema = new mongoose.Schema(
  {
    code: { type: String, unique: true, sparse: true, trim: true },
    shortCode: { type: String, default: '' },
    name: { type: String, required: true, trim: true },
    marathiName: { type: String, default: '' },
    category: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    halfPrice: { type: Number, default: null },
    hasPortions: { type: Boolean, default: false },
    veg: { type: Boolean, default: true },
    popular: { type: Boolean, default: false },
    available: { type: Boolean, default: true },
    image: { type: String, default: '' },
    tag: { type: String, default: '' },
    badge: { type: String, default: '' },
    badges: { type: [String], default: [] },
    components: { type: [String], default: [] },
    emoji: { type: String, default: '🍽️' },
    rating: { type: Number, default: 4.5 },
    spicy: { type: Number, default: 0, min: 0, max: 3 },
    weight: { type: String, default: 'Full Plate' },
    halfWeight: { type: String, default: 'Half Plate' },
    variations: { type: [variationSchema], default: [] },
    addonsList: { type: [addonSchema], default: [] },
    kitchenStation: { type: String, enum: ['kitchen', 'bar', 'tandoor', 'dessert'], default: 'kitchen' },
  },
  { timestamps: true }
);

menuItemSchema.index({ category: 1, available: 1 });
menuItemSchema.index({ name: 'text', description: 'text', category: 'text' });

module.exports = mongoose.model('MenuItem', menuItemSchema);

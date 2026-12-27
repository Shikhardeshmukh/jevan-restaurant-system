const mongoose = require('mongoose');

const tableOrderItemSchema = new mongoose.Schema(
  {
    menuItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem' },
    id: { type: String },
    name: { type: String, required: true },
    marathiName: { type: String, default: '' },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    portion: { type: String, enum: ['Full', 'Half', 'Regular', null], default: null },
    category: { type: String, default: 'Main Course' },
    notes: { type: String, default: '' },
    isVeg: { type: Boolean, default: true },
    shortCode: { type: String, default: '' },
    customization: { type: String, default: '' },
    selectedVariation: { type: String, default: '' },
    selectedAddons: { type: [String], default: [] },
    timestamp: { type: String, default: '' },
    image: { type: String, default: '' },
    kotNo: { type: String, default: '' },
  },
  { _id: false }
);

const tableSchema = new mongoose.Schema(
  {
    tableId: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, default: '' },
    zone: { type: String, default: 'AC' },
    floor: { type: String, default: 'Ground Floor' },
    section: { type: String, default: 'Main Hall (GF)' },
    seats: { type: Number, default: 4, min: 1 },
    status: {
      type: String,
      enum: ['blank', 'running', 'kot', 'printed', 'paid', 'reserved', 'cleaning'],
      default: 'blank',
    },
    guests: { type: Number, default: 0 },
    serverName: { type: String, default: '' },
    billNo: { type: String, default: '' },
    kotNo: { type: String, default: '' },
    seatedAt: { type: Date },
    amount: { type: Number, default: 0 },
    discount: { type: Number, default: 0, min: 0 },
    orderType: { type: String, enum: ['Dine In', 'Delivery', 'Pick Up'], default: 'Dine In' },
    customerName: { type: String, default: '' },
    customerPhone: { type: String, default: '' },
    customerLocation: { type: String, default: '' },
    paymentMode: { type: String, default: '' },
    items: { type: [tableOrderItemSchema], default: [] },
    activeOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    // QR Code & Geofence metadata
    qrActive: { type: Boolean, default: true },
    qrToken: { type: String, default: '' },
    qrUrl: { type: String, default: '' },
    qrGeneratedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Table', tableSchema);

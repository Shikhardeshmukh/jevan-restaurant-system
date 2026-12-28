const mongoose = require('mongoose');

const orderLineSchema = new mongoose.Schema(
  {
    menuItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem' },
    name: { type: String, required: true },
    marathiName: { type: String, default: '' },
    category: { type: String, default: 'Main Course' },
    portion: { type: String, enum: ['Full', 'Half', 'Regular', null], default: null },
    unitPrice: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true },
    notes: { type: String, default: '' },
    isVeg: { type: Boolean, default: true },
    selectedVariation: { type: String, default: '' },
    selectedAddons: { type: [String], default: [] },
    status: { type: String, enum: ['active', 'cancelled'], default: 'active' },
    cancelReason: { type: String, default: '' },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    restaurantId: { type: String, default: 'default', index: true },
    idempotencyKey: { type: String, unique: true, sparse: true },
    kotNo: { type: String, required: true, index: true },
    billNo: { type: String, default: '', index: true },
    orderType: {
      type: String,
      enum: ['Dine In', 'Takeaway', 'Pick Up', 'Delivery'],
      default: 'Dine In',
    },
    source: {
      type: String,
      enum: ['POS', 'Captain', 'QR', 'Website', 'Swiggy', 'Zomato', 'Phone', 'Direct'],
      default: 'POS',
    },
    tableId: { type: String, default: '', index: true },
    tableLabel: { type: String, default: '' },
    floorZone: { type: String, default: '' },
    serverName: { type: String, default: '' },
    customerName: { type: String, default: 'Walk-in Guest' },
    customerPhone: { type: String, default: '' },
    customerLocation: { type: String, default: '' },
    guests: { type: Number, default: 1 },
    items: { type: [orderLineSchema], default: [] },
    subtotal: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    discountCode: { type: String, default: '' },
    cgstRate: { type: Number, default: 2.5 },
    sgstRate: { type: Number, default: 2.5 },
    cgst: { type: Number, default: 0 },
    sgst: { type: Number, default: 0 },
    serviceCharge: { type: Number, default: 0 },
    roundOff: { type: Number, default: 0 },
    grandTotal: { type: Number, default: 0 },
    notes: { type: String, default: '' },
    status: {
      type: String,
      enum: ['new', 'accepted', 'preparing', 'ready', 'served', 'billing', 'completed', 'cancelled', 'rejected', 'hold'],
      default: 'new',
      index: true,
    },
    priority: { type: String, enum: ['normal', 'urgent'], default: 'normal' },
    rejectedReason: { type: String, default: '' },
    acceptedAt: { type: Date },
    preparingAt: { type: Date },
    readyAt: { type: Date },
    servedAt: { type: Date },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Paid', 'Due', 'Partial', 'Refunded'],
      default: 'Pending',
    },
    paymentMode: {
      type: String,
      enum: ['Pending', 'Cash', 'UPI', 'Card', 'Credit / Due', 'Online Paid', 'COD', 'Mixed'],
      default: 'Pending',
    },
    paidAmount: { type: Number, default: 0 },
    dueAmount: { type: Number, default: 0 },
    syncStatus: { type: String, enum: ['local', 'cloud-received', 'local-accepted', 'kitchen-acked'], default: 'local' },
    // Geofence verification record for QR orders
    geofence: {
      verified: { type: Boolean, default: false },
      distanceMeters: { type: Number, default: null },
      radiusMeters: { type: Number, default: null },
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      accuracyMeters: { type: Number, default: null },
      verifiedAt: { type: Date },
    },
    holdReason: { type: String, default: '' },
    kotPrintedCount: { type: Number, default: 0 },
    billPrintedCount: { type: Number, default: 0 },
    settledAt: { type: Date },
  },
  { timestamps: true }
);

orderSchema.index({ restaurantId: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);

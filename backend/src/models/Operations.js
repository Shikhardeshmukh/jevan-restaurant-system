const mongoose = require('mongoose');

const waiterCallSchema = new mongoose.Schema(
  {
    tableId: { type: String, required: true, uppercase: true, trim: true },
    requestType: {
      type: String,
      enum: ['assistance', 'water', 'bill', 'cutlery', 'clean', 'other'],
      default: 'assistance',
    },
    label: { type: String, default: 'Call Server' },
    customNote: { type: String, default: '' },
    status: { type: String, enum: ['pending', 'acknowledged', 'resolved', 'cancelled'], default: 'pending' },
    handledBy: { type: String, default: '' },
    geofenceDistanceMeters: { type: Number, default: null },
  },
  { timestamps: true }
);

const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    email: { type: String, default: '', lowercase: true, trim: true },
    address: { type: String, default: '' },
    locality: { type: String, default: '' },
    tier: { type: String, enum: ['VIP', 'Regular', 'New', 'Corporate'], default: 'New' },
    totalVisits: { type: Number, default: 1 },
    totalSpend: { type: Number, default: 0 },
    dueBalance: { type: Number, default: 0 },
    loyaltyPoints: { type: Number, default: 0 },
    favoriteDish: { type: String, default: '' },
    preferredChannel: { type: String, default: 'Dine In' },
    gstNumber: { type: String, default: '' },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

const taxRuleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    code: { type: String, required: true, unique: true },
    rate: { type: Number, required: true },
    type: { type: String, enum: ['percentage', 'fixed'], default: 'percentage' },
    applicability: { type: String, default: 'All' },
    taxNumber: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
    description: { type: String, default: '' },
  },
  { timestamps: true }
);

const discountRuleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    code: { type: String, required: true, unique: true, uppercase: true },
    type: { type: String, enum: ['percentage', 'fixed'], default: 'percentage' },
    value: { type: Number, required: true },
    minOrderAmount: { type: Number, default: 0 },
    maxDiscountCap: { type: Number, default: null },
    applicability: { type: String, default: 'All' },
    isActive: { type: Boolean, default: true },
    description: { type: String, default: '' },
  },
  { timestamps: true }
);

const alertSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: '' },
    category: {
      type: String,
      enum: ['Table', 'Inventory', 'Online Order', 'Kitchen', 'Reservation', 'System', 'Printer'],
      default: 'System',
    },
    severity: { type: String, enum: ['critical', 'warning', 'info'], default: 'info' },
    sourceLabel: { type: String, default: '' },
    tableId: { type: String, default: '' },
    isRead: { type: Boolean, default: false },
    isResolved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const cashFlowSchema = new mongoose.Schema(
  {
    voucherNo: { type: String, required: true },
    category: { type: String, default: 'Dine In' },
    flowDirection: { type: String, enum: ['in', 'out'], required: true },
    channel: { type: String, default: 'Counter' },
    paymentMode: { type: String, default: 'Cash' },
    referenceNo: { type: String, default: '' },
    customerOrParty: { type: String, default: '' },
    note: { type: String, default: '' },
    handledBy: { type: String, default: '' },
    amount: { type: Number, required: true },
  },
  { timestamps: true }
);

const feedbackSchema = new mongoose.Schema(
  {
    customerName: { type: String, default: 'Guest' },
    customerPhone: { type: String, default: '' },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '' },
    favoriteDish: { type: String, default: '' },
    orderType: { type: String, default: 'Dine In' },
    billNo: { type: String, default: '' },
    status: { type: String, enum: ['Published', 'Needs Follow-up', 'Resolved'], default: 'Published' },
    managerReply: { type: String, default: '' },
  },
  { timestamps: true }
);

const inventoryItemSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    category: { type: String, default: 'Ingredients' },
    availableQty: { type: Number, default: 0 },
    minStockLevel: { type: Number, default: 5 },
    unit: { type: String, default: 'kg' },
    unitCost: { type: Number, default: 0 },
    supplier: { type: String, default: '' },
  },
  { timestamps: true }
);

const printJobSchema = new mongoose.Schema(
  {
    jobType: { type: String, enum: ['bill', 'kot', 'test'], required: true },
    printerId: { type: String, required: true },
    printerName: { type: String, default: '' },
    printerIp: { type: String, required: true },
    printerPort: { type: Number, default: 9100 },
    paperWidth: { type: String, enum: ['80mm', '58mm'], default: '80mm' },
    referenceNo: { type: String, default: '' },
    tableId: { type: String, default: '' },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    previewText: { type: String, required: true },
    rawBase64: { type: String, required: true },
    mode: { type: String, enum: ['direct-tcp', 'relay-queue', 'preview-only'], default: 'preview-only' },
    status: { type: String, enum: ['queued', 'printing', 'printed', 'failed', 'previewed'], default: 'queued' },
    attempts: { type: Number, default: 0 },
    errorMessage: { type: String, default: '' },
    claimedAt: { type: Date },
    printedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = {
  WaiterCall: mongoose.model('WaiterCall', waiterCallSchema),
  Customer: mongoose.model('Customer', customerSchema),
  TaxRule: mongoose.model('TaxRule', taxRuleSchema),
  DiscountRule: mongoose.model('DiscountRule', discountRuleSchema),
  Alert: mongoose.model('Alert', alertSchema),
  CashFlow: mongoose.model('CashFlow', cashFlowSchema),
  Feedback: mongoose.model('Feedback', feedbackSchema),
  InventoryItem: mongoose.model('InventoryItem', inventoryItemSchema),
  PrintJob: mongoose.model('PrintJob', printJobSchema),
};

const mongoose = require('mongoose');

const supplierSchema = new mongoose.Schema(
  {
    restaurantId: { type: String, default: 'default', index: true },
    name: { type: String, required: true, trim: true },
    contactPerson: { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    gstin: { type: String, default: '' },
    address: { type: String, default: '' },
    category: { type: String, default: 'General' },
    notes: { type: String, default: '' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const purchaseOrderSchema = new mongoose.Schema(
  {
    restaurantId: { type: String, default: 'default', index: true },
    poNumber: { type: String, required: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
    supplierName: { type: String, required: true },
    items: [
      {
        inventoryItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', default: null },
        sku: { type: String, default: '' },
        name: { type: String, required: true },
        quantity: { type: Number, required: true, min: 0.01 },
        unit: { type: String, default: 'kg' },
        unitCost: { type: Number, required: true, min: 0 },
        lineTotal: { type: Number, required: true, min: 0 },
      },
    ],
    totalAmount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['ordered', 'received', 'cancelled'], default: 'ordered' },
    paymentStatus: { type: String, enum: ['unpaid', 'partial', 'paid'], default: 'unpaid' },
    receivedAt: { type: Date, default: null },
    notes: { type: String, default: '' },
    createdBy: { type: String, default: '' },
  },
  { timestamps: true }
);
purchaseOrderSchema.index({ restaurantId: 1, poNumber: 1 }, { unique: true });

const expenseSchema = new mongoose.Schema(
  {
    restaurantId: { type: String, default: 'default', index: true },
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Ingredients', 'Utilities', 'Rent', 'Salary', 'Maintenance', 'Marketing', 'Packaging', 'Other'],
      default: 'Other',
    },
    amount: { type: Number, required: true, min: 0 },
    paymentMode: { type: String, enum: ['Cash', 'UPI', 'Card', 'Bank Transfer'], default: 'Cash' },
    date: { type: String, required: true, index: true },
    vendor: { type: String, default: '' },
    notes: { type: String, default: '' },
    recordedBy: { type: String, default: '' },
  },
  { timestamps: true }
);

const stockMovementSchema = new mongoose.Schema(
  {
    restaurantId: { type: String, default: 'default', index: true },
    inventoryItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', required: true, index: true },
    sku: { type: String, default: '' },
    itemName: { type: String, required: true },
    type: { type: String, enum: ['in', 'out', 'adjustment', 'wastage', 'purchase'], required: true },
    quantity: { type: Number, required: true },
    unit: { type: String, default: 'kg' },
    reason: { type: String, default: '' },
    referenceNo: { type: String, default: '' },
    recordedBy: { type: String, default: '' },
    balanceAfter: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const dayClosingSchema = new mongoose.Schema(
  {
    restaurantId: { type: String, default: 'default', index: true },
    date: { type: String, required: true },
    totalOrders: { type: Number, default: 0 },
    completedOrders: { type: Number, default: 0 },
    cancelledOrders: { type: Number, default: 0 },
    grossSales: { type: Number, default: 0 },
    discounts: { type: Number, default: 0 },
    cgst: { type: Number, default: 0 },
    sgst: { type: Number, default: 0 },
    netRevenue: { type: Number, default: 0 },
    expectedCash: { type: Number, default: 0 },
    countedCash: { type: Number, default: 0 },
    cashDifference: { type: Number, default: 0 },
    upiTotal: { type: Number, default: 0 },
    cardTotal: { type: Number, default: 0 },
    dueTotal: { type: Number, default: 0 },
    totalExpenses: { type: Number, default: 0 },
    notes: { type: String, default: '' },
    closedBy: { type: String, default: '' },
    closedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);
dayClosingSchema.index({ restaurantId: 1, date: 1 }, { unique: true });

module.exports = {
  Supplier: mongoose.model('Supplier', supplierSchema),
  PurchaseOrder: mongoose.model('PurchaseOrder', purchaseOrderSchema),
  Expense: mongoose.model('Expense', expenseSchema),
  StockMovement: mongoose.model('StockMovement', stockMovementSchema),
  DayClosing: mongoose.model('DayClosing', dayClosingSchema),
};

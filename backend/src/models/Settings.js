const mongoose = require('mongoose');
const config = require('../config/env');

const printerConfigSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    role: { type: String, enum: ['billing', 'kitchen', 'bar', 'both'], required: true },
    ip: { type: String, required: true },
    port: { type: Number, default: 9100 },
    paperWidth: { type: String, enum: ['80mm', '58mm'], default: '80mm' },
    charsPerLine: { type: Number, default: 48 },
    enabled: { type: Boolean, default: true },
    autoPrint: { type: Boolean, default: true },
    copies: { type: Number, default: 1, min: 1, max: 5 },
    buzzer: { type: Boolean, default: true },
    autoCut: { type: Boolean, default: true },
  },
  { _id: false }
);

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'default' },
    restaurantName: { type: String, default: 'जेवण फॅमिली रेस्टॉरंट' },
    restaurantEnglishName: { type: String, default: 'Jevan Family Restaurant' },
    tagline: { type: String, default: 'Pure Maharashtrian & Multi-Cuisine Dining' },
    address: { type: String, default: 'FC Road, Shivajinagar, Pune - 411005' },
    phone: { type: String, default: '07969 223344' },
    email: { type: String, default: 'info@jevanrestaurant.in' },
    websiteUrl: { type: String, default: 'https://www.jevanrestaurant.in' },
    qrMenuUrl: { type: String, default: 'https://qr-menu-ordering-app.vercel.app' },
    gstin: { type: String, default: '27AABCT8192K1Z9' },
    fssai: { type: String, default: '11521034000412' },
    cgstRate: { type: Number, default: 2.5 },
    sgstRate: { type: Number, default: 2.5 },
    serviceChargeRate: { type: Number, default: 0 },
    currencySymbol: { type: String, default: '₹' },
    invoicePrefix: { type: String, default: 'B' },
    kotPrefix: { type: String, default: 'KOT' },
    nextBillNumber: { type: Number, default: 1050 },
    nextKotNumber: { type: Number, default: 1050 },
    soundAlerts: { type: Boolean, default: true },
    openingTime: { type: String, default: '11:00' },
    closingTime: { type: String, default: '23:00' },
    bookingSlotMinutes: { type: Number, default: 90 },
    geofence: {
      enabled: { type: Boolean, default: config.geofence.enabled },
      lat: { type: Number, default: config.geofence.lat },
      lng: { type: Number, default: config.geofence.lng },
      radiusMeters: { type: Number, default: config.geofence.radiusMeters },
      accuracyBufferMeters: { type: Number, default: config.geofence.accuracyBufferMeters },
    },
    printing: {
      mode: {
        type: String,
        enum: ['direct-tcp', 'relay-queue', 'preview-only'],
        default: config.printer.mode,
      },
      footerMessage: { type: String, default: 'Thank you for dining with us! Visit Again.' },
      upiId: { type: String, default: 'jevanrestaurant@upi' },
      printers: {
        type: [printerConfigSchema],
        default: () => [
          {
            id: 'billing-main',
            name: 'Billing Counter 80mm Thermal',
            role: 'billing',
            ip: config.printer.billingIp,
            port: 9100,
            paperWidth: '80mm',
            charsPerLine: 48,
            enabled: true,
            autoPrint: true,
            copies: 1,
            buzzer: false,
            autoCut: true,
          },
          {
            id: 'kitchen-kot',
            name: 'Kitchen KOT 80mm Thermal',
            role: 'kitchen',
            ip: config.printer.kitchenIp,
            port: 9100,
            paperWidth: '80mm',
            charsPerLine: 48,
            enabled: true,
            autoPrint: true,
            copies: 1,
            buzzer: true,
            autoCut: true,
          },
        ],
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);

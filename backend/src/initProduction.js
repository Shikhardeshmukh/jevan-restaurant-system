const Restaurant = require('./models/Restaurant');
const Settings = require('./models/Settings');
const KitchenStation = require('./models/KitchenStation');
const config = require('./config/env');

/**
 * Clean, zero-demo-data production initialization.
 * Creates only baseline system configuration (Restaurant record, Settings, KitchenStations).
 * Does NOT insert fake menu items, fake customers, fake orders, or hardcoded passwords.
 */
async function initProductionDatabase() {
  await Restaurant.findOneAndUpdate(
    { restaurantId: 'default' },
    {
      $setOnInsert: {
        restaurantId: 'default',
        englishName: 'Jevan Restaurant',
        isConfigured: false,
        active: true,
      },
    },
    { upsert: true, new: true }
  );

  await Settings.findOneAndUpdate(
    { key: 'default' },
    {
      $setOnInsert: {
        key: 'default',
        geofence: {
          enabled: config.geofence.enabled,
          lat: config.geofence.lat,
          lng: config.geofence.lng,
          radiusMeters: config.geofence.radiusMeters,
          accuracyBufferMeters: config.geofence.accuracyBufferMeters,
        },
        printing: {
          mode: config.printer.mode,
          footerMessage: 'Thank you for dining with us!',
          upiId: '',
          printers: [
            {
              id: 'billing-main',
              name: 'Billing Counter Thermal',
              role: 'billing',
              ip: config.printer.billingIp,
              port: config.printer.billingPort,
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
              name: 'Kitchen KOT Thermal',
              role: 'kitchen',
              ip: config.printer.kitchenIp,
              port: config.printer.kitchenPort,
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
    { upsert: true, new: true }
  );

  const defaultStations = [
    { code: 'kitchen', name: 'Main Kitchen', categories: ['Main Course', 'Starters', 'Rice', 'Breads'], sortOrder: 1 },
    { code: 'bar', name: 'Beverages & Bar', categories: ['Drinks', 'Beverages'], sortOrder: 2 },
    { code: 'dessert', name: 'Desserts', categories: ['Desserts'], sortOrder: 3 },
  ];
  for (const s of defaultStations) {
    await KitchenStation.findOneAndUpdate(
      { restaurantId: 'default', code: s.code },
      { $setOnInsert: { ...s, restaurantId: 'default', active: true } },
      { upsert: true }
    );
  }
}

module.exports = { initProductionDatabase };

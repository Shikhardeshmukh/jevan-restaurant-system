/**
 * Jevan Restaurant Ecosystem — Interactive First-Run Setup Wizard
 * Generates cryptographically secure secrets, writes backend/.env (never hardcoded),
 * initializes clean MongoDB system records (NO demo data!), and creates the real Owner account.
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q, def = '') => new Promise((res) => rl.question(`${q}${def ? ` [${def}]` : ''}: `, (a) => res((a || def).trim())));

async function main() {
  console.log('\n=======================================================');
  console.log('  Jevan Restaurant Management Ecosystem — Setup Wizard');
  console.log('  (Clean Production Install — ZERO Demo Data)');
  console.log('=======================================================\n');

  const envPath = path.resolve(__dirname, '../.env');
  const mongoUri = await ask('MongoDB URI', 'mongodb://127.0.0.1:27017/jevan_restaurant');
  const restaurantName = await ask('Restaurant Display Name (Local/Marathi)', 'Jevan Restaurant');
  const englishName = await ask('Restaurant English Name', 'Jevan Restaurant');
  const address = await ask('Full Address', '');
  const phone = await ask('Restaurant Phone', '');
  const gstin = await ask('GSTIN (leave blank if pending verification)', '');
  const fssai = await ask('FSSAI License No (leave blank if pending)', '');
  const lat = await ask('Entrance Latitude (Google Maps)', '18.5204');
  const lng = await ask('Entrance Longitude (Google Maps)', '73.8567');
  const radius = await ask('QR Geofence Radius (meters)', '150');
  const printMode = await ask('Print Mode (direct-tcp | relay-queue | preview-only)', 'direct-tcp');
  const billingIp = await ask('Billing Thermal Printer IP (port 9100)', '192.168.1.100');
  const kitchenIp = await ask('Kitchen Thermal Printer IP (port 9100)', '192.168.1.101');
  const qrMenuUrl = await ask('QR Menu Base URL (HTTPS required for phone GPS)', 'http://localhost:5173');

  const ownerName = await ask('\nInitial Owner Full Name', '');
  const ownerUsername = await ask('Initial Owner Username', 'owner');
  const ownerEmail = await ask('Initial Owner Email', '');
  const ownerPassword = await ask('Initial Owner Password (8+ characters)', '');

  if (!ownerName || !ownerEmail || ownerPassword.length < 8) {
    console.error('\nERROR: Owner name, email, and an 8+ character password are required.');
    process.exit(1);
  }

  const secret = () => crypto.randomBytes(36).toString('base64url');
  const envContent = [
    `NODE_ENV=production`,
    `PORT=5000`,
    `TZ=Asia/Kolkata`,
    `MONGODB_URI=${mongoUri}`,
    `JWT_SECRET=${secret()}`,
    `QR_SECRET=${secret()}`,
    `PRINT_RELAY_KEY=${secret()}`,
    `JWT_EXPIRES_IN=12h`,
    `QR_MENU_URL=${qrMenuUrl}`,
    `ALLOWED_ORIGINS=https://www.jevanrestaurant.in,https://jevanrestaurant.in,${qrMenuUrl},http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:5176,http://localhost:5177,http://localhost:3000,http://localhost:5000`,
    `RESTAURANT_LAT=${lat}`,
    `RESTAURANT_LNG=${lng}`,
    `GEOFENCE_RADIUS_METERS=${radius}`,
    `ALLOW_ACCURACY_BUFFER_METERS=50`,
    `GEOFENCE_ENABLED=true`,
    `PRINT_MODE=${printMode}`,
    `BILLING_PRINTER_IP=${billingIp}`,
    `BILLING_PRINTER_PORT=9100`,
    `KITCHEN_PRINTER_IP=${kitchenIp}`,
    `KITCHEN_PRINTER_PORT=9100`,
    `PRINTER_PAPER_WIDTH=80mm`,
    `PRINTER_CHARS_PER_LINE=48`,
  ].join('\n') + '\n';

  fs.writeFileSync(envPath, envContent, { mode: 0o600 });
  console.log(`\nSaved ${envPath} with fresh cryptographically secure secrets.`);

  // Now initialize clean DB & create real owner account
  require('dotenv').config({ path: envPath });
  const { connectDB, disconnectDB } = require('../src/config/db');
  const { initProductionDatabase } = require('../src/initProduction');
  const User = require('../src/models/User');
  const Restaurant = require('../src/models/Restaurant');
  const Settings = require('../src/models/Settings');

  await connectDB(mongoUri);
  await initProductionDatabase();

  const existingUsers = await User.countDocuments();
  if (existingUsers === 0) {
    const passwordHash = await User.hashPassword(ownerPassword);
    await User.create({
      restaurantId: 'default',
      username: ownerUsername.toLowerCase(),
      email: ownerEmail.toLowerCase(),
      passwordHash,
      displayName: ownerName,
      initials: ownerName.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase() || 'OW',
      role: 'owner',
      allowedPortals: ['outlets', 'jevan-store', 'pos', 'captain', 'kitchen'],
      phone,
    });
    console.log(`Created initial Owner account: ${ownerUsername}`);
  } else {
    console.log(`Skipped owner creation (${existingUsers} user(s) already exist — existing data preserved).`);
  }

  await Restaurant.findOneAndUpdate(
    { restaurantId: 'default' },
    { $set: { name: restaurantName, englishName, address, phone, email: ownerEmail, gstin, fssai, isConfigured: true } },
    { upsert: true }
  );
  await Settings.findOneAndUpdate(
    { key: 'default' },
    { $set: { restaurantName, restaurantEnglishName: englishName, address, phone, email: ownerEmail, gstin, fssai, qrMenuUrl } },
    { upsert: true }
  );

  await disconnectDB();
  rl.close();
  console.log('\nSetup complete! Run START.bat to launch the Jevan Restaurant Ecosystem.\n');
}

main().catch((err) => {
  console.error('Setup failed:', err.message);
  rl.close();
  process.exit(1);
});

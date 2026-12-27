/**
 * Interactive MongoDB Atlas Setup Script (runs locally on your PC — secrets stay private!)
 * 1. Prompts for your MongoDB Atlas MONGODB_URI
 * 2. Generates strong random JWT_SECRET, QR_SECRET, and PRINT_RELAY_KEY
 * 3. Writes backend/.env
 * 4. Connects to MongoDB Atlas and seeds Jevan Restaurant data
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const readline = require('readline');
const { connectDB, disconnectDB } = require('../src/config/db');
const { seedDatabase } = require('../src/seedData');

const envPath = path.resolve(__dirname, '../.env');

function ask(rl, question, defaultVal = '') {
  return new Promise((resolve) => {
    const suffix = defaultVal ? ` [${defaultVal}]` : '';
    rl.question(`${question}${suffix}: `, (ans) => {
      resolve(ans.trim() || defaultVal);
    });
  });
}

(async () => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  console.log('\n=======================================================');
  console.log('  Jevan Restaurant — MongoDB Atlas One-Step Connector');
  console.log('  (Runs locally — your password never leaves your PC)');
  console.log('=======================================================\n');

  try {
    const mongoUri = await ask(rl, '1. Paste your MongoDB Atlas connection string (mongodb+srv://...)');
    if (!mongoUri || !/^mongodb(\+srv)?:\/\//.test(mongoUri)) {
      console.error('\nERROR: Please paste a valid mongodb:// or mongodb+srv:// URI.');
      process.exitCode = 1;
      return;
    }

    const lat = await ask(rl, '2. Restaurant Latitude (from Google Maps)', '18.5204');
    const lng = await ask(rl, '3. Restaurant Longitude (from Google Maps)', '73.8567');
    const ownerPass = await ask(rl, '4. Set Owner password (for login "owner")', 'owner123');
    const managerPass = await ask(rl, '5. Set Manager password (for login "manager")', 'manager123');
    const cashierPass = await ask(rl, '6. Set Cashier password (for login "cashier")', 'cashier123');
    const captainPass = await ask(rl, '7. Set Captain password (for login "captain")', 'captain123');
    const billingIp = await ask(rl, '8. Billing 80mm Printer IP', '192.168.1.100');
    const kitchenIp = await ask(rl, '9. Kitchen KOT 80mm Printer IP', '192.168.1.101');
    const printMode = await ask(rl, '10. Print Mode (relay-queue / direct-tcp / preview-only)', 'relay-queue');

    const jwtSecret = crypto.randomBytes(32).toString('hex');
    const qrSecret = crypto.randomBytes(32).toString('hex');
    const relayKey = crypto.randomBytes(24).toString('hex');

    const envContent = [
      'NODE_ENV=production',
      'PORT=5000',
      `MONGODB_URI=${mongoUri}`,
      `JWT_SECRET=${jwtSecret}`,
      `QR_SECRET=${qrSecret}`,
      `PRINT_RELAY_KEY=${relayKey}`,
      'JWT_EXPIRES_IN=24h',
      'QR_MENU_URL=https://menu.jevanrestaurant.in',
      'ALLOWED_ORIGINS=https://www.jevanrestaurant.in,https://jevanrestaurant.in,https://pos.jevanrestaurant.in,https://captain.jevanrestaurant.in,https://menu.jevanrestaurant.in,https://owner.jevanrestaurant.in,https://possbilling-jevan.vercel.app,https://captian-app.vercel.app,https://qr-menu-ordering-app.vercel.app,https://jevan-owner-dashboard.vercel.app,http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:5176,http://localhost:5000',
      `RESTAURANT_LAT=${lat}`,
      `RESTAURANT_LNG=${lng}`,
      'GEOFENCE_RADIUS_METERS=300',
      'GEOFENCE_ENABLED=true',
      'ALLOW_ACCURACY_BUFFER_METERS=50',
      `PRINT_MODE=${printMode}`,
      `BILLING_PRINTER_IP=${billingIp}`,
      'BILLING_PRINTER_PORT=9100',
      `KITCHEN_PRINTER_IP=${kitchenIp}`,
      'KITCHEN_PRINTER_PORT=9100',
      'PRINTER_PAPER_WIDTH=80mm',
      'PRINTER_CHARS_PER_LINE=48',
      '',
    ].join('\n');

    fs.writeFileSync(envPath, envContent, 'utf8');
    console.log('\nSaved backend/.env with strong generated secrets.');

    process.env.SEED_OWNER_PASSWORD = ownerPass;
    process.env.SEED_MANAGER_PASSWORD = managerPass;
    process.env.SEED_CASHIER_PASSWORD = cashierPass;
    process.env.SEED_CAPTAIN_PASSWORD = captainPass;

    console.log('Testing connection to MongoDB Atlas...');
    await connectDB(mongoUri);
    console.log('CONNECTED to MongoDB Atlas!');

    console.log('Seeding Jevan Restaurant collections (users, tables T01-T12, menu, taxes, 300m geofence, 80mm printers)...');
    await seedDatabase({ onlyIfEmpty: false });
    console.log('DONE! Your MongoDB Atlas database is fully set up and seeded.');
    console.log('\nNext: Copy backend/.env values into Render (api.jevanrestaurant.in) or run "npm start"!');
  } catch (err) {
    console.error('\nCONNECTION FAILED:', err.message);
    console.error('Check: (1) Password has no unencoded special chars, (2) Atlas Network Access allows 0.0.0.0/0.');
    process.exitCode = 1;
  } finally {
    await disconnectDB().catch(() => {});
    rl.close();
  }
})();

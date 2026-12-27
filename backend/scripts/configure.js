/**
 * Set restaurant details, printers, location and passwords in MongoDB.
 *   node scripts/configure.js --lat 18.52 --lng 73.85 --radius 100 --gstin XXX --fssai XXX
 *   node scripts/configure.js --mode direct-tcp --billing-ip 192.168.1.100 --kitchen-ip 192.168.1.101
 *   node scripts/configure.js --user owner --password "a-long-new-password"
 */
const config = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const { getOrCreateSettings } = require('../src/routes/settings');
const User = require('../src/models/User');

const args = {};
for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];

(async () => {
  if (!Object.keys(args).length) throw new Error('Nothing to change. See the examples at the top of this file.');
  await connectDB(config.mongoUri);

  if (args.user) {
    if (!args.password || args.password.length < 8) throw new Error('--password must be at least 8 characters.');
    const user = await User.findOne({ username: args.user.toLowerCase() });
    if (!user) throw new Error(`No user "${args.user}".`);
    user.passwordHash = await User.hashPassword(args.password);
    await user.save();
    console.log(`Password changed for ${user.username}.`);
  }

  const settings = await getOrCreateSettings();
  const text = { name: 'restaurantEnglishName', address: 'address', phone: 'phone', gstin: 'gstin', fssai: 'fssai', 'qr-menu-url': 'qrMenuUrl' };
  for (const [flag, field] of Object.entries(text)) if (args[flag] !== undefined) settings[field] = args[flag];
  for (const [flag, field] of Object.entries({ lat: 'lat', lng: 'lng', radius: 'radiusMeters' })) {
    if (args[flag] === undefined) continue;
    const value = Number(args[flag]);
    if (!Number.isFinite(value)) throw new Error(`--${flag} must be a number.`);
    settings.geofence[field] = value;
  }
  if (args.mode) settings.printing.mode = args.mode;
  if (args.upi !== undefined) settings.printing.upiId = args.upi;
  if (args.footer !== undefined) settings.printing.footerMessage = args.footer;
  for (const role of ['billing', 'kitchen']) {
    const printer = settings.printing.printers.find((p) => p.role === role);
    if (printer && args[`${role}-ip`]) printer.ip = args[`${role}-ip`];
    if (printer && args[`${role}-port`]) printer.port = Number(args[`${role}-port`]);
  }
  await settings.save();
  console.log({
    geofence: settings.geofence.toObject(),
    printMode: settings.printing.mode,
    printers: settings.printing.printers.map((p) => `${p.role} ${p.ip}:${p.port}`),
    gstin: settings.gstin,
    fssai: settings.fssai,
  });
  await disconnectDB();
})().catch(async (err) => {
  console.error(err.message);
  await disconnectDB();
  process.exit(1);
});

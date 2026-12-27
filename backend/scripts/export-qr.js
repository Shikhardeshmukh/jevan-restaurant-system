/** Writes one printable standee per table to backend/qr-standees/. Open each file and press Print. */
const fs = require('fs');
const path = require('path');
const config = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const { getOrCreateSettings } = require('../src/routes/settings');
const Table = require('../src/models/Table');
const { generateTableQrBundle, buildStandeeHtml } = require('../src/services/qrService');

(async () => {
  await connectDB(config.mongoUri);
  const settings = await getOrCreateSettings();
  const out = path.join(__dirname, '../qr-standees');
  fs.mkdirSync(out, { recursive: true });
  const tables = await Table.find().sort({ tableId: 1 });
  for (const table of tables) {
    const bundle = await generateTableQrBundle(table, settings);
    const file = path.join(out, `table-${table.tableId.replace(/[^A-Z0-9-]/g, '_')}.html`);
    fs.writeFileSync(file, buildStandeeHtml(bundle, settings));
  }
  console.log(`${tables.length} standees written to ${out}\nQR codes open: ${settings.qrMenuUrl}`);
  await disconnectDB();
})().catch(async (err) => {
  console.error(err.message);
  await disconnectDB();
  process.exit(1);
});

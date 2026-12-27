/**
 * Instant Live Preview Server (Zero external setup required)
 * Starts an in-memory MongoDB instance, seeds Jevan sample data,
 * and launches the full Express + Socket.IO API + Test Console + Booking Widget
 * on http://localhost:5000
 */
const http = require('http');
const { Server } = require('socket.io');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('./app');
const config = require('./config/env');
const { connectDB } = require('./config/db');
const { setIO } = require('./services/socketService');
const { seedDatabase } = require('./seedData');

(async () => {
  try {
    let mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      console.log('Starting local in-memory MongoDB for live preview...');
      const mongod = await MongoMemoryServer.create();
      mongoUri = mongod.getUri();
      const cleanup = async () => {
        await mongod.stop();
        process.exit(0);
      };
      process.on('SIGINT', cleanup);
      process.on('SIGTERM', cleanup);
    }

    await connectDB(mongoUri);
    console.log('MongoDB connected.');

    await seedDatabase({ onlyIfEmpty: false });
    console.log('Seeded Jevan Restaurant demo data (300m geofence, 80mm printers, T01-T12, menu, staff).');

    const server = http.createServer(app);
    const io = new Server(server, {
      cors: { origin: config.allowedOrigins, credentials: true },
    });
    io.use((socket, next) => next(new Error('Live events are disabled in demo mode')));
    setIO(io);

    server.listen(config.port, '127.0.0.1', () => {
      console.log('');
      console.log('======================================================');
      console.log(`  LIVE PREVIEW READY:  http://localhost:${config.port}`);
      console.log(`  Test Console:        http://localhost:${config.port}/test-console`);
      console.log(`  Booking Widget:      http://localhost:${config.port}/booking`);
      console.log(`  API Health:          http://localhost:${config.port}/api/health`);
      console.log(`  T01 QR Standee:      http://localhost:${config.port}/api/tables/T01/qr?format=html`);
      console.log('======================================================');
    });
  } catch (err) {
    console.error('Failed to launch live preview:', err);
    process.exit(1);
  }
})();

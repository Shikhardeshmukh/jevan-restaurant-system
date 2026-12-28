const http = require('http');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const app = require('./app');
const config = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { setIO } = require('./services/socketService');
const { seedDatabase } = require('./seedData');
const { initProductionDatabase } = require('./initProduction');

const ALLOWED_ROOMS = new Set(['pos', 'captain', 'owner', 'kitchen', 'manager', 'staff']);

async function start() {
  try {
    console.log(`Connecting to MongoDB at ${config.mongoUri.replace(/\/\/[^@]+@/, '//***@')}...`);
    await connectDB();
    console.log('MongoDB connected.');

    await initProductionDatabase();
    if (config.env !== 'production' && process.env.AUTO_SEED_DEMO === 'true') {
      const result = await seedDatabase({ onlyIfEmpty: true });
      if (result.seeded) {
        console.log('Dev/demo sample data seeded into MongoDB.');
      }
    }

    const server = http.createServer(app);
    const io = new Server(server, {
      cors: {
        origin: config.allowedOrigins,
        credentials: true,
      },
    });
    setIO(io);

    // Live events carry customer details, so only logged-in staff may listen.
    io.use((socket, next) => {
      try {
        socket.user = jwt.verify(socket.handshake.auth?.token || '', config.jwtSecret);
        next();
      } catch {
        next(new Error('Authentication required'));
      }
    });

    io.on('connection', (socket) => {
      socket.emit('connected', { message: 'Connected to Jevan Realtime Server', time: new Date().toISOString() });
      socket.on('join:room', (room) => {
        if (typeof room === 'string' && ALLOWED_ROOMS.has(room)) {
          socket.join(room);
        }
      });
    });

    const shutdown = (signal) => {
      console.log(`Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        try {
          io.close();
          await disconnectDB();
        } finally {
          process.exit(0);
        }
      });
      setTimeout(() => process.exit(1), 10000).unref();
    };
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('unhandledRejection', (err) => {
      console.error('[UnhandledRejection]', err);
    });
    process.on('uncaughtException', (err) => {
      console.error('[UncaughtException]', err);
      shutdown('uncaughtException');
    });

    server.listen(config.port, () => {
      console.log('');
      console.log('======================================================');
      console.log(`  Jevan Restaurant Backend running on port ${config.port}`);
      console.log(`  API Health:    http://localhost:${config.port}/api/health`);
      if (config.env !== 'production') {
        console.log(`  Test Console:  http://localhost:${config.port}/test-console`);
      }
      console.log(`  Table Booking: http://localhost:${config.port}/booking`);
      console.log(`  Geofence:      ${config.geofence.radiusMeters}m (enabled=${config.geofence.enabled})`);
      console.log(`  Printer Mode:  ${config.printer.mode} (${config.printer.paperWidth})`);
      console.log('======================================================');
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();

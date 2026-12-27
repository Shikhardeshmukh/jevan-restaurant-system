const dns = require('dns');
const mongoose = require('mongoose');
const config = require('./env');

async function connectDB(uri = config.mongoUri) {
  mongoose.set('strictQuery', true);
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });
  } catch (err) {
    // Windows / ISP DNS sometimes rejects mongodb+srv:// SRV lookups with ECONNREFUSED.
    // Retry once using public DNS resolvers (Google 8.8.8.8 / Cloudflare 1.1.1.1).
    if (String(uri).startsWith('mongodb+srv://') && /querySrv\s+(ECONNREFUSED|ETIMEOUT|ENOTFOUND)/i.test(err.message)) {
      console.log('Local DNS blocked SRV lookup — retrying via Google/Cloudflare DNS (8.8.8.8, 1.1.1.1)...');
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 15000,
      });
    } else {
      throw err;
    }
  }

  return mongoose.connection;
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = { connectDB, disconnectDB };

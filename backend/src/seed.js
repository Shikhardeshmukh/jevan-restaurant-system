const { connectDB, disconnectDB } = require('./config/db');
const { seedDatabase } = require('./seedData');

(async () => {
  try {
    await connectDB();
    const res = await seedDatabase({ onlyIfEmpty: false });
    console.log('Seed completed:', res);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
})();

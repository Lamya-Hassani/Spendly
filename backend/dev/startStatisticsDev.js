/**
 * Development only. From backend/:  node dev/startStatisticsDev.js
 * Uses its own database (spendly_dashboard_dev), reset at each start.
 */
process.env.JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret';
const mongoose = require('mongoose');
const { generateToken } = require('../src/utils/auth');
const { createDevApp, seedDemo } = require('./statisticsDevApp');

const PORT = 5001;

(async () => {
  await mongoose.connect('mongodb://127.0.0.1:27017/spendly_dashboard_dev');
  await mongoose.connection.dropDatabase();
  const userId = await seedDemo(new Date().toISOString().slice(0, 7));
  const app = createDevApp();
  // Lets the app open a demo session while the login screen does not exist yet
  app.get('/dev/token', (req, res) => res.json({ token: generateToken(userId) }));
  app.listen(PORT, () => console.log(`Statistics dev API on http://localhost:${PORT}`));
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});

// Run from backend/ with a local MongoDB:  node --test test/statistics.test.js
process.env.JWT_SECRET = 'test-secret';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { generateToken } = require('../src/utils/auth');
const { createDevApp, seedDemo } = require('../dev/statisticsDevApp');

const MONTH = '2026-12';
const { ObjectId } = mongoose.Types;
let server;
let base;
let userId;

const get = async (path, user = userId) => {
  const headers = user ? { Authorization: `Bearer ${generateToken(user)}` } : {};
  const response = await fetch(`${base}${path}`, { headers });
  return { status: response.status, body: await response.json() };
};

before(async () => {
  // Own database, created and dropped by this test only
  await mongoose.connect(`mongodb://127.0.0.1:27017/spendly_test_${process.pid}`, {
    serverSelectionTimeoutMS: 5000,
  });
  userId = await seedDemo(MONTH);
  await seedDemo(MONTH); // a second user, whose data must never appear
  server = createDevApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}/api/statistics`;
});

after(async () => {
  if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  server?.close();
});

test('monthly: total, budget and trend', async () => {
  const { status, body } = await get(`/monthly?month=${MONTH}`);
  assert.equal(status, 200);
  assert.equal(body.success, true);
  assert.equal(body.data.totalMinor, 123050);
  assert.equal(body.data.transactionCount, 6);
  assert.deepEqual(body.data.budget, { limitMinor: 200000, remainingMinor: 76950, usedPercentage: 61.5 });
  assert.deepEqual(body.data.trend.map((item) => [item.month, item.totalMinor]), [
    ['2026-07', 0], ['2026-08', 75000], ['2026-09', 0],
    ['2026-10', 120000], ['2026-11', 98000], ['2026-12', 123050],
  ]);
});

test('categories: grouped, sorted, with percentages', async () => {
  const { body } = await get(`/categories?month=${MONTH}`);
  assert.deepEqual(
    body.data.categories.map((item) => [item.name, item.totalMinor, item.percentage]),
    [['Shopping', 45000, 36.6], ['Food', 44050, 35.8], ['Education', 22000, 17.9], ['Transport', 12000, 9.8]]
  );
});

test('month boundaries are UTC: first instant included, next month excluded', async () => {
  const user = new ObjectId();
  const row = (date, amountMinor) => ({ userId: user, categoryId: new ObjectId(), amountMinor, date: new Date(date) });
  await mongoose.connection.collection('transactions').insertMany([
    row('2026-11-30T23:59:59.999Z', 1),
    row('2026-12-01T00:00:00.000Z', 10),
    row('2026-12-31T23:59:59.999Z', 100),
    row('2027-01-01T00:00:00.000Z', 1000),
  ]);
  assert.equal((await get(`/monthly?month=${MONTH}`, user)).body.data.totalMinor, 110);
  assert.equal((await get(`/categories?month=${MONTH}`, user)).body.data.totalMinor, 110);
});

test("a category owned by another user is not exposed", async () => {
  const user = new ObjectId();
  const db = mongoose.connection;
  const foreign = await db.collection('categories').findOne({ userId });
  await db.collection('transactions').insertOne({
    userId: user, categoryId: foreign._id, amountMinor: 500, date: new Date('2026-12-10'),
  });
  const { body } = await get(`/categories?month=${MONTH}`, user);
  assert.equal(body.data.categories[0].name, 'Unknown');
});

test('overspending gives a negative remaining amount', async () => {
  const user = new ObjectId();
  const db = mongoose.connection;
  await db.collection('transactions').insertOne({ userId: user, categoryId: new ObjectId(), amountMinor: 1500, date: new Date('2026-12-10') });
  await db.collection('budgets').insertMany([
    { userId: user, categoryId: new ObjectId(), month: MONTH, limitMinor: 9999 }, // category budget: ignored
    { userId: user, categoryId: null, month: MONTH, limitMinor: 1000 },
  ]);
  const { body } = await get(`/monthly?month=${MONTH}`, user);
  assert.deepEqual(body.data.budget, { limitMinor: 1000, remainingMinor: -500, usedPercentage: 150 });
});

test('user without data gets zeros, not an error', async () => {
  const user = new ObjectId();
  const monthly = await get(`/monthly?month=${MONTH}`, user);
  assert.equal(monthly.body.data.totalMinor, 0);
  assert.equal(monthly.body.data.budget, null);
  assert.deepEqual((await get(`/categories?month=${MONTH}`, user)).body.data.categories, []);
});

test('invalid month is 400, missing token is 401', async () => {
  for (const month of ['2026-13', '2026-1', 'abc']) {
    assert.equal((await get(`/monthly?month=${month}`)).status, 400);
  }
  assert.equal((await get('/monthly?month=2026-12&month=2026-11')).status, 400);
  assert.deepEqual((await get('/monthly', null)).body, { success: false, message: 'Invalid or expired token' });
  assert.equal((await get('/categories', null)).status, 401);
});

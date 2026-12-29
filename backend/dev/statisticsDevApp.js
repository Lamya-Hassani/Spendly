/**
 * Development only: runs the statistics module alone, before the merge.
 * It replaces what the other branches will provide (JWT middleware, transaction list, login).
 */
const express = require('express');
const mongoose = require('mongoose');
const { verifyToken } = require('../src/utils/auth');
const { sendSuccess, sendError } = require('../src/utils/response');
const statisticsRoutes = require('../src/routes/statisticsRoutes');

const { ObjectId } = mongoose.Types;

const requireToken = (req, res, next) => {
  try {
    const [, token] = (req.headers.authorization || '').split(' ');
    req.user = { userId: verifyToken(token).userId };
    return next();
  } catch (error) {
    return sendError(res, 401, 'Invalid or expired token');
  }
};

const createDevApp = () => {
  const app = express();
  // Only needed to preview the app in a browser
  app.use((req, res, next) => {
    res.set({ 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Authorization' });
    return req.method === 'OPTIONS' ? res.sendStatus(204) : next();
  });
  app.use('/api/statistics', requireToken, statisticsRoutes);

  // Same response shape as GET /api/transactions on feature/transactions
  app.get('/api/transactions', requireToken, async (req, res) => {
    const db = mongoose.connection;
    const userId = new ObjectId(req.user.userId);
    const start = new Date(`${req.query.month}-01T00:00:00Z`);
    const end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);
    const transactions = await db.collection('transactions')
      .find({ userId, date: { $gte: start, $lt: end } }).sort({ date: -1 }).toArray();
    const categories = await db.collection('categories').find({ userId }).toArray();
    return sendSuccess(res, 200, 'Transactions retrieved successfully', transactions.map((item) => ({
      ...item,
      category: categories.find((category) => category._id.equals(item.categoryId)) || null,
    })));
  });

  app.use((error, req, res, next) => sendError(res, 500, 'Internal server error'));
  return app;
};

/** Inserts demo data for one user, relative to `month`, and returns the user's id. */
const seedDemo = async (month) => {
  const db = mongoose.connection;
  const userId = new ObjectId();
  const [food, transport, shopping, education] = [
    ['Food', '#FFB86B', 'utensils'],
    ['Transport', '#60A5FA', 'bus'],
    ['Shopping', '#F472B6', 'bag'],
    ['Education', '#34D399', 'book'],
  ].map(([name, color, icon]) => ({ _id: new ObjectId(), userId, name, color, icon }));
  await db.collection('categories').insertMany([food, transport, shopping, education]);

  const [year, monthNumber] = month.split('-').map(Number);
  const expense = (offset, day, category, title, amountMinor) => ({
    userId, categoryId: category._id, title, amountMinor, currency: 'MAD',
    date: new Date(Date.UTC(year, monthNumber - 1 + offset, day, 12)), createdAt: new Date(),
  });
  await db.collection('transactions').insertMany([
    expense(0, 3, food, 'Lunch', 6000),
    expense(0, 5, transport, 'Tram card', 3000),
    expense(0, 9, shopping, 'Shoes', 45000),
    expense(0, 12, education, 'Books', 22000),
    expense(0, 15, food, 'Groceries', 38050),
    expense(0, 20, transport, 'Train', 9000),
    expense(-1, 10, shopping, 'Jacket', 98000),
    expense(-2, 10, food, 'Groceries', 120000),
    expense(-4, 10, education, 'Course', 75000),
  ]);
  await db.collection('budgets').insertOne({
    userId, categoryId: null, month, limitMinor: 200000, currency: 'MAD', createdAt: new Date(),
  });
  return userId;
};

module.exports = { createDevApp, seedDemo };

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createCategory,
} = require('../src/controllers/categoryController');
const {
  createBudget,
} = require('../src/controllers/budgetController');

const authenticatedUserId = '507f1f77bcf86cd799439011';

const createResponse = () => ({
  statusCode: null,
  body: null,
  status(statusCode) {
    this.statusCode = statusCode;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test('category controller requires an authenticated user', async () => {
  const response = createResponse();
  await createCategory({ body: { name: 'Food' } }, response);
  assert.equal(response.statusCode, 401);
  assert.equal(response.body.success, false);
});

test('category controller rejects client-supplied ownership', async () => {
  const response = createResponse();
  await createCategory(
    {
      user: { userId: authenticatedUserId },
      body: { name: 'Food', userId: '507f1f77bcf86cd799439012' },
    },
    response
  );
  assert.equal(response.statusCode, 400);
  assert.match(response.body.message, /Unexpected field: userId/);
});

test('budget controller rejects client-supplied ownership', async () => {
  const response = createResponse();
  await createBudget(
    {
      user: { userId: authenticatedUserId },
      body: {
        month: '2026-12',
        limitMinor: 200000,
        userId: '507f1f77bcf86cd799439012',
      },
    },
    response
  );
  assert.equal(response.statusCode, 400);
  assert.match(response.body.message, /Unexpected field: userId/);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const Category = require('../src/models/Category');
const Budget = require('../src/models/Budget');

const userId = '507f1f77bcf86cd799439011';

test('category schema requires an owner and stores trimmed names', () => {
  const category = new Category({ userId, name: ' Food ' });
  assert.equal(category.validateSync(), undefined);
  assert.equal(category.name, 'Food');
  assert.equal(new Category({ name: 'Food' }).validateSync().errors.userId.kind, 'required');
});

test('budget schema validates positive integer minor units and defaults to general scope', () => {
  const budget = new Budget({
    userId,
    month: '2026-12',
    limitMinor: 200000,
  });
  assert.equal(budget.validateSync(), undefined);
  assert.equal(budget.categoryId, null);
  assert.equal(
    new Budget({ userId, month: '2026-12', limitMinor: 1.5 })
      .validateSync()
      .errors.limitMinor.kind,
    'user defined'
  );
});

test('category and budget schemas define their per-owner unique indexes', () => {
  assert(
    Category.schema
      .indexes()
      .some(
        ([keys, options]) =>
          keys.userId === 1 && keys.name === 1 && options.unique
      )
  );
  assert(
    Budget.schema
      .indexes()
      .some(
        ([keys, options]) =>
          keys.userId === 1 &&
          keys.month === 1 &&
          keys.categoryId === 1 &&
          options.unique
      )
  );
});

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  isValidMonth,
  isValidObjectId,
  validateBudget,
  validateCategory,
} = require('../src/services/categoryBudgetValidation');

test('category validation trims names and rejects blank names', () => {
  assert.deepEqual(validateCategory({ name: ' Food ' }), {
    data: { name: 'Food' },
  });
  assert.match(validateCategory({ name: '  ' }).error, /non-empty/);
});

test('category updates require at least one supported field', () => {
  assert.match(validateCategory({}, true).error, /at least one/i);
  assert.match(validateCategory({ userId: '507f1f77bcf86cd799439011' }).error, /Unexpected field/);
});

test('month and ObjectId validators reject malformed values', () => {
  assert.equal(isValidMonth('2026-12'), true);
  assert.equal(isValidMonth('2026-13'), false);
  assert.equal(isValidMonth('0000-01'), false);
  assert.equal(isValidObjectId('507f1f77bcf86cd799439011'), true);
  assert.equal(isValidObjectId('not-an-id'), false);
});

test('budget validation requires positive integer minor units and preserves general scope', () => {
  assert.deepEqual(
    validateBudget({ categoryId: null, month: '2026-12', limitMinor: 200000 }),
    { data: { categoryId: null, month: '2026-12', limitMinor: 200000 } }
  );
  assert.match(
    validateBudget({ month: '2026-12', limitMinor: 1.5 }).error,
    /positive integer/
  );
  assert.match(
    validateBudget({ month: '2026-12', limitMinor: 100, categoryId: 'bad' }).error,
    /category ID/
  );
});

test('budget update accepts partial fields but rejects an empty update', () => {
  assert.deepEqual(validateBudget({ limitMinor: 40000 }, true), {
    data: { limitMinor: 40000 },
  });
  assert.match(validateBudget({}, true).error, /at least one/i);
});

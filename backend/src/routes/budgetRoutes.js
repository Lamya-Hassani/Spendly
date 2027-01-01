const express = require('express');
const {
  createBudget,
  deleteBudget,
  listBudgets,
  updateBudget,
} = require('../controllers/budgetController');

const router = express.Router();

// Mount behind the shared JWT middleware in backend/src/app.js.
router.get('/', listBudgets);
router.post('/', createBudget);
router.put('/:id', updateBudget);
router.delete('/:id', deleteBudget);

module.exports = router;

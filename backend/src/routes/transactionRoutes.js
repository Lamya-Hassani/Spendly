const express = require('express');
const {
  listTransactions,
  createTransaction,
  getTransactionById,
  updateTransaction,
  deleteTransaction,
} = require('../controllers/transactionController');

const router = express.Router();

// Mount behind the shared JWT auth middleware in backend/src/app.js:
// app.use('/api/transactions', authMiddleware, transactionRoutes);
router.get('/', listTransactions);
router.post('/', createTransaction);
router.get('/:id', getTransactionById);
router.put('/:id', updateTransaction);
router.delete('/:id', deleteTransaction);

module.exports = router;

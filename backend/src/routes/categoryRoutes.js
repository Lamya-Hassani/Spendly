const express = require('express');
const {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} = require('../controllers/categoryController');

const router = express.Router();

// Mount behind the shared JWT middleware in backend/src/app.js.
router.get('/', listCategories);
router.post('/', createCategory);
router.put('/:id', updateCategory);
router.delete('/:id', deleteCategory);

module.exports = router;

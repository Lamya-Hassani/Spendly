const express = require('express');
const { monthly, categories } = require('../controllers/statisticsController');

const router = express.Router();

// Mount behind the shared JWT middleware in backend/src/app.js:
// app.use('/api/statistics', authMiddleware, statisticsRoutes);
router.get('/monthly', monthly);
router.get('/categories', categories);

module.exports = router;

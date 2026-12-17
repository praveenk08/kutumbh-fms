const express = require('express');
const router = express.Router();
const { getDashboardAnalytics } = require('../controllers/analyticsController');

router.get('/summary', getDashboardAnalytics);

module.exports = router;
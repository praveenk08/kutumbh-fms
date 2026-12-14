const express = require('express');
const router = express.Router();
const { login, getCurrentUser, getAuditLogs } = require('../controllers/authController');
const { authenticateToken, authorizeRoles } = require('../middlewares/authMiddleware');

router.post('/login', login);
router.get('/me', authenticateToken, getCurrentUser);
router.get('/audit-logs', authenticateToken, authorizeRoles('ADMIN', 'PRADHAN'), getAuditLogs);

module.exports = router;
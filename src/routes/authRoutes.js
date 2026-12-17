const express = require('express');
const router = express.Router();
const {
  login,
  getCurrentUser,
  getAuditLogs,
  getUsers,
  createUser,
  updateUser,
  resetUserPassword,
} = require('../controllers/authController');
const { authenticateToken, authorizeRoles } = require('../middlewares/authMiddleware');

router.post('/login', login);
router.get('/me', authenticateToken, getCurrentUser);
router.get('/audit-logs', authenticateToken, authorizeRoles('ADMIN', 'PRADHAN'), getAuditLogs);

// User Management Routes (Only ADMIN)
router.get('/users', authenticateToken, authorizeRoles('ADMIN'), getUsers);
router.post('/users', authenticateToken, authorizeRoles('ADMIN'), createUser);
router.put('/users/:id', authenticateToken, authorizeRoles('ADMIN'), updateUser);
router.patch('/users/:id/reset-password', authenticateToken, authorizeRoles('ADMIN'), resetUserPassword);

module.exports = router;
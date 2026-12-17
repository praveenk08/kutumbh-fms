/**
 * @file src/utils/auditLogger.js
 * @description Non-blocking Audit Trail logger for family & member operations
 */
const { pool } = require('../config/mysql');

async function logAudit(req, action, targetToken = null, details = '') {
  try {
    const userId = req.user ? req.user.id : null;
    const username = req.user ? req.user.username : 'system';

    await pool.query(
      'INSERT INTO audit_logs (user_id, username, action, target_token, details) VALUES (?, ?, ?, ?, ?)',
      [userId, username, action, targetToken, details]
    );
  } catch (err) {
    console.error('[AuditLog Error]:', err.message);
  }
}

module.exports = { logAudit };
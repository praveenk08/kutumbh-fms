const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/mysql');

async function login(req, res, next) {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'यूज़रनेम और पासवर्ड आवश्यक हैं।' });
    }

    const [rows] = await pool.query('SELECT * FROM users WHERE username = ? AND is_active = 1 LIMIT 1', [username.trim()]);
    const user = rows[0];

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ success: false, message: 'गलत यूज़रनेम या पासवर्ड!' });
    }

    const payload = {
      id: user.id,
      username: user.username,
      fullName: user.full_name,
      role: user.role,
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET || 'kutumbh_fms_super_secret_key_2026', {
      expiresIn: process.env.JWT_EXPIRES_IN || '12h',
    });

    await pool.query(
      'INSERT INTO audit_logs (user_id, username, action, details) VALUES (?, ?, ?, ?)',
      [user.id, user.username, 'LOGIN', `Logged in with role ${user.role}`]
    );

    res.json({
      success: true,
      message: 'लॉगिन सफल!',
      data: { token, user: payload },
    });
  } catch (err) {
    next(err);
  }
}

async function getCurrentUser(req, res) {
  res.json({ success: true, data: req.user });
}

async function getAuditLogs(req, res, next) {
  try {
    const [logs] = await pool.query('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100');
    res.json({ success: true, data: logs });
  } catch (err) {
    next(err);
  }
}

module.exports = { login, getCurrentUser, getAuditLogs };
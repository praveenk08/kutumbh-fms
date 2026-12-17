const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/mysql');
const { logAudit } = require('../utils/auditLogger');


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


// 1. सभी यूज़र्स की सूची देखें (Password hash कभी नहीं भेजते)
async function getUsers(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT id, username, full_name, role, is_active, created_at FROM users ORDER BY id ASC'
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

// 2. नया यूज़र बनाएं
async function createUser(req, res, next) {
  try {
    const { username, fullName, role, password } = req.body;
    if (!username || !fullName || !password) {
      return res.status(400).json({ success: false, message: 'यूज़रनेम, पूरा नाम और पासवर्ड आवश्यक हैं।' });
    }
    const cleanUsername = username.trim().toLowerCase();
    const validRoles = ['ADMIN', 'PRADHAN', 'SAHAYAK'];
    const userRole = validRoles.includes(role) ? role : 'SAHAYAK';

    const [existing] = await pool.query('SELECT id FROM users WHERE username = ?', [cleanUsername]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'यह यूज़रनेम पहले से मौजूद है।' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (username, full_name, role, password_hash, is_active) VALUES (?, ?, ?, ?, 1)',
      [cleanUsername, fullName.trim(), userRole, passwordHash]
    );

    await logAudit(req, 'CREATE_USER', cleanUsername, `नया यूज़र बनाया गया: ${fullName} (${userRole})`);

    res.status(201).json({
      success: true,
      message: 'नया यूज़र सफलतापूर्वक बन गया।',
      data: { id: result.insertId, username: cleanUsername, full_name: fullName, role: userRole, is_active: 1 },
    });
  } catch (err) {
    next(err);
  }
}

// 3. यूज़र का स्टेटस (Active/Inactive) या रोल बदलें
async function updateUser(req, res, next) {
  try {
    const userId = Number(req.params.id);
    const { fullName, role, isActive } = req.body;

    // खुद को इनएक्टिव करने से रोकें
    if (userId === req.user.id && Number(isActive) === 0) {
      return res.status(400).json({ success: false, message: 'आप अपने ही एडमिन अकाउंट को निष्क्रिय नहीं कर सकते।' });
    }

    const validRoles = ['ADMIN', 'PRADHAN', 'SAHAYAK'];
    const userRole = validRoles.includes(role) ? role : 'SAHAYAK';

    await pool.query(
      'UPDATE users SET full_name = ?, role = ?, is_active = ? WHERE id = ?',
      [fullName.trim(), userRole, isActive ? 1 : 0, userId]
    );

    await logAudit(req, 'UPDATE_USER', `USER-${userId}`, `रोल: ${userRole}, स्थिति: ${isActive ? 'Active' : 'Inactive'}`);

    res.json({ success: true, message: 'यूज़र विवरण अपडेट हो गया।' });
  } catch (err) {
    next(err);
  }
}

// 4. एडमिन द्वारा यूज़र का पासवर्ड रीसेट करें
async function resetUserPassword(req, res, next) {
  try {
    const userId = Number(req.params.id);
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'नया पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, userId]);

    await logAudit(req, 'RESET_PASSWORD', `USER-${userId}`, 'एडमिन द्वारा पासवर्ड रीसेट किया गया');

    res.json({ success: true, message: 'पासवर्ड सफलतापूर्वक रीसेट हो गया।' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  login,
  getCurrentUser,
  getAuditLogs,
  getUsers,
  createUser,
  updateUser,
  resetUserPassword,
};
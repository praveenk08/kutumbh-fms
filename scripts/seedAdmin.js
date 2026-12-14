/**
 * @file scripts/seedAdmin.js
 * @description Seeds initial Admin & Panchayat Sahayak accounts into MySQL
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool } = require('../src/config/mysql');

async function seedUsers() {
  try {
    const adminHash = await bcrypt.hash('Admin@123', 10);
    const sahayakHash = await bcrypt.hash('Sahayak@123', 10);

    await pool.query(
      `INSERT IGNORE INTO users (username, full_name, role, password_hash) VALUES 
       ('admin', 'प्रवीण कुमार (Admin)', 'ADMIN', ?),
       ('sahayak', 'पंचायत सहायक (रुस्तमपुर)', 'SAHAYAK', ?)`,
      [adminHash, sahayakHash]
    );

    console.log('✅ Default users seeded successfully! (admin / Admin@123)');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    process.exit(1);
  }
}

seedUsers();
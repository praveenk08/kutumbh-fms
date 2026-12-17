/**
 * @file src/controllers/analyticsController.js
 * @description Aggregates demographic, economic, and village-level census metrics
 */
const { pool } = require('../config/mysql');

async function getDashboardAnalytics(req, res, next) {
  try {
    // 1. कुल परिवार और सत्यापन स्थिति
    const [familyStats] = await pool.query(`
      SELECT 
        COUNT(*) AS totalFamilies,
        SUM(CASE WHEN verification_status = 'VERIFIED' THEN 1 ELSE 0 END) AS verifiedFamilies,
        SUM(CASE WHEN verification_status = 'PENDING' THEN 1 ELSE 0 END) AS pendingFamilies,
        SUM(CASE WHEN verification_status = 'REJECTED' THEN 1 ELSE 0 END) AS rejectedFamilies
      FROM families
    `);

    // 2. कुल सक्रिय सदस्य व लिंगानुपात
    const [genderStats] = await pool.query(`
      SELECT 
        COALESCE(gender, 'अज्ञात') AS label,
        COUNT(*) AS count
      FROM members
      WHERE is_active = 1
      GROUP BY gender
    `);

    // 3. आयु वर्ग वितरण (Age Brackets)
    const [ageStats] = await pool.query(`
      SELECT 
        CASE 
          WHEN age IS NULL THEN 'अज्ञात (Unknown)'
          WHEN age < 18 THEN '0-17 वर्ष (नाबालिग)'
          WHEN age BETWEEN 18 AND 35 THEN '18-35 वर्ष (युवा)'
          WHEN age BETWEEN 36 AND 59 THEN '36-59 वर्ष (वयस्क)'
          ELSE '60+ वर्ष (वरिष्ठ नागरिक)'
        END AS ageGroup,
        COUNT(*) AS count
      FROM members
      WHERE is_active = 1
      GROUP BY ageGroup
      ORDER BY MIN(COALESCE(age, 999))
    `);

    // 4. राशन कार्ड श्रेणी (Ration Card Breakdown)
    const [rationStats] = await pool.query(`
      SELECT 
        COALESCE(NULLIF(ration_card_category, ''), 'NONE') AS category,
        COUNT(*) AS count
      FROM families
      GROUP BY category
    `);

    // 5. शिक्षा स्तर (Top Education Levels)
    const [educationStats] = await pool.query(`
      SELECT 
        COALESCE(NULLIF(education_level, ''), 'अज्ञात / दर्ज नहीं') AS education,
        COUNT(*) AS count
      FROM members
      WHERE is_active = 1
      GROUP BY education
      ORDER BY count DESC
      LIMIT 8
    `);

    // 6. ग्राम / टोला-वार सारांश (Village & Tola Summary)
    const [villageStats] = await pool.query(`
      SELECT 
        COALESCE(f.village, 'अज्ञात') AS village,
        COALESCE(NULLIF(f.tola_mohalla, ''), 'मुख्य ग्राम') AS tola,
        COUNT(DISTINCT f.family_token) AS familiesCount,
        COUNT(m.id) AS membersCount,
        SUM(CASE WHEN m.gender LIKE '%पुरुष%' OR m.gender = 'Male' THEN 1 ELSE 0 END) AS maleCount,
        SUM(CASE WHEN m.gender LIKE '%महिला%' OR m.gender = 'Female' THEN 1 ELSE 0 END) AS femaleCount
      FROM families f
      LEFT JOIN members m ON f.family_token = m.family_token AND m.is_active = 1
      GROUP BY f.village, tola
      ORDER BY familiesCount DESC
    `);

    res.json({
      success: true,
      data: {
        summary: familyStats[0],
        genderStats,
        ageStats,
        rationStats,
        educationStats,
        villageStats,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getDashboardAnalytics };
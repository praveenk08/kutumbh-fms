const jwt = require('jsonwebtoken');

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'अनधिकृत पहुँच (Unauthorized): कृपया पहले लॉगिन करें।',
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'kutumbh_fms_super_secret_key_2026');
    req.user = decoded; // { id, username, fullName, role }
    next();
  } catch (err) {
    return res.status(403).json({
      success: false,
      message: 'सत्र समाप्त हो गया है (Invalid/Expired Token): कृपया पुनः लॉगिन करें।',
    });
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `अनुमति अस्वीकृत: यह कार्य केवल (${allowedRoles.join(', ')}) कर सकते हैं।`,
      });
    }
    next();
  };
}

module.exports = { authenticateToken, authorizeRoles };
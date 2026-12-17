/**
 * @file validateMiddleware.js
 * @description Request schema validation middleware using Zod.
 */

const ApiResponse = require('../utils/apiResponse');
const validate = (schema) => (req, res, next) => {
  try {
    req.body = schema.parse(req.body);
    next();
  } catch (err) {
    const rawIssues = err.issues || err.errors || [];
    const formattedErrors = Array.isArray(rawIssues)
      ? rawIssues.map((e) => ({
          field: Array.isArray(e.path) ? e.path.join('.') : '',
          message: e.message,
        }))
      : null;

    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: formattedErrors,
    });
  }
};

module.exports = validate;
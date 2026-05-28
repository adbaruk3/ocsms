/**
 * Request Validation Middleware
 * =============================
 * Validates incoming request data using express-validator rules
 * 
 * Usage: Applied to routes that have validation chains
 * Example: POST /login with body validation rules
 */

const { validationResult } = require('express-validator');

/**
 * validateRequest() - Check for validation errors
 * 
 * This middleware:
 * 1. Collects all validation errors from the request
 * 2. Returns 400 error if any validation fails
 * 3. Formats error messages for client readability
 * 4. Proceeds to next middleware if all validations pass
 */
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  // Check if any validation errors exist
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Invalid request data.',
      // Format errors with field name and message
      errors: errors.array().map(err => ({ field: err.param, message: err.msg }))
    });
  }
  next();
};

module.exports = { validateRequest };

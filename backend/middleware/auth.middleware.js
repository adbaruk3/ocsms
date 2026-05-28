/**
 * Authentication Middleware
 * =========================
 * Handles JWT token verification and role-based access control
 */

const jwt = require('jsonwebtoken');
const db = require('../config/db');

/**
 * authenticate() - Verify JWT token and validate user
 * 
 * This middleware:
 * 1. Extracts JWT token from Authorization header
 * 2. Verifies token signature using JWT_SECRET
 * 3. Checks if user exists and is active in database
 * 4. Attaches user info to request object for use in controllers
 * 
 * Returns 401 if token is missing, invalid, or expired
 * Returns 403 if user is deactivated
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    // Check for Authorization header in format "Bearer <token>"
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
    }

    // Extract token from "Bearer <token>" format
    const token = authHeader.split(' ')[1];
    // Verify token and decode it using JWT_SECRET
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Query database to verify user exists and is active
    const [rows] = await db.query(
      'SELECT id, username, full_name, role, is_active FROM users WHERE id = ?',
      [decoded.id]
    );

    if (!rows.length) {
      return res.status(401).json({ success: false, message: 'User not found or deactivated.' });
    }

    // Check if user account is active
    if (!rows[0].is_active) {
      if (rows[0].role === 'student') {
        return res.status(403).json({
          success: false,
          deactivated: true,
          message: 'Your account has been deactivated because your grade report has been issued and your clearance process is complete. Your academic records are safely stored. Please contact the Registrar Office if you need a copy of your records.'
        });
      }
      return res.status(401).json({ success: false, message: 'Your account has been deactivated. Contact the administrator.' });
    }

    // Attach user info to request for use in controllers
    req.user = rows[0];
    next();
  } catch (err) {
    // Handle expired tokens
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token expired. Please login again.' });
    }
    // Handle invalid tokens
    return res.status(401).json({ success: false, message: 'Invalid token.' });
  }
};

/**
 * authorize(...roles) - Role-based access control
 * 
 * Usage: app.use(authenticate, authorize('admin', 'cost_officer'))
 * 
 * This middleware:
 * 1. Checks if user is authenticated
 * 2. Verifies user has one of the allowed roles
 * 3. Blocks access if user role not in allowed list
 * 
 * Returns 403 (Forbidden) if user role not authorized
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Not authenticated.' });
    }
    // Check if user's role is in the allowed roles list
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role(s): ${roles.join(', ')}`
      });
    }
    next();
  };
};

module.exports = { authenticate, authorize };

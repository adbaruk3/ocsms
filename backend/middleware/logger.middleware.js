/**
 * Activity Logging Middleware
 * ============================
 * Records user actions for audit trail and accountability
 * 
 * Logs all important operations:
 * - User login/logout
 * - Data creation, modification, deletion
 * - Cost assignments and payments
 * - Agreement status changes
 * 
 * Used for:
 * - Admin monitoring
 * - Compliance and audit requirements
 * - Debugging and troubleshooting
 */

const db = require('../config/db');

/**
 * logActivity() - Insert activity record into database
 * 
 * Parameters:
 * - userId: ID of the user performing the action
 * - action: Type of action (e.g., 'LOGIN', 'CREATE_AGREEMENT', 'APPROVE_PAYMENT')
 * - entity: Type of entity affected (e.g., 'users', 'cost_agreements', 'payments')
 * - entityId: ID of the specific entity (e.g., agreement ID, payment ID)
 * - details: Additional context or description
 * - ipAddress: IP address of the user for security tracking
 */
const logActivity = async (userId, action, entity, entityId, details, ipAddress) => {
  try {
    await db.query(
      'INSERT INTO activity_logs (user_id, action, entity, entity_id, details, ip_address) VALUES (?, ?, ?, ?, ?, ?)',
      [userId || null, action, entity || null, entityId || null, details || null, ipAddress || null]
    );
  } catch (err) {
    console.error('Activity log error:', err.message);
  }
};

/**
 * activityLogger() - Express middleware for automatic logging
 * 
 * Usage: app.use(authenticate, activityLogger('CREATE_AGREEMENT', 'cost_agreements'))
 * 
 * This middleware:
 * 1. Monitors when a response is sent
 * 2. Logs the action only if request succeeded (status < 400)
 * 3. Only logs for authenticated users
 * 4. Automatically extracts client IP address
 */
const activityLogger = (action, entity) => {
  return (req, res, next) => {
    // Hook into response finish event
    res.on('finish', () => {
      // Log only successful operations (status 200-399) and authenticated users
      if (res.statusCode < 400 && req.user) {
        const ip = req.ip || req.connection?.remoteAddress;
        logActivity(req.user.id, action, entity, null, null, ip);
      }
    });
    next();
  };
};

module.exports = { logActivity, activityLogger };

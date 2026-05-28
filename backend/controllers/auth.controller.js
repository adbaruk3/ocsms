/**
 * Authentication Controller
 * =========================
 * Handles user login, logout, password management, and profile updates
 * 
 * Key Features:
 * - JWT-based authentication
 * - Password hashing with bcrypt
 * - Student profile fetching on login
 * - Account deactivation handling
 * - Activity logging for security
 */

const bcrypt = require('bcryptjs'); // For password hashing and comparison
const jwt = require('jsonwebtoken'); // For JWT token creation and verification
const db = require('../config/db');
const { logActivity } = require('../middleware/logger.middleware');

/**
 * login() - Authenticate user and return JWT token
 * 
 * POST /api/auth/login
 * 
 * Process:
 * 1. Validate username and password provided
 * 2. Query database for active user
 * 3. Compare provided password with stored hash using bcrypt
 * 4. Generate JWT token valid for 8 hours
 * 5. Fetch student profile if user is a student
 * 6. Log the login activity for audit trail
 * 
 * Returns JWT token and user info on success
 * Returns 401 Unauthorized if credentials invalid or account deactivated
 */
const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Username and password are required.' });
    }

    // Query for active user with matching username
    const [rows] = await db.query(
      'SELECT * FROM users WHERE username = ? AND is_active = TRUE',
      [username.trim()]
    );

    if (!rows.length) {
      // Check if user exists but is inactive (deactivated)
      const [inactiveRows] = await db.query(
        'SELECT id, role FROM users WHERE username = ?',
        [username.trim()]
      );
      if (inactiveRows.length) {
        // Different message for deactivated students vs other users
        if (inactiveRows[0].role === 'student') {
          return res.status(401).json({
            success: false,
            deactivated: true,
            message: 'Your account has been deactivated because your grade report has been issued and your clearance process is complete.'
          });
        }
        return res.status(401).json({ success: false, message: 'Your account has been deactivated. Contact the administrator.' });
      }
      return res.status(401).json({ success: false, message: 'Invalid username or password.' });
    }

    const user = rows[0];
    
    // Compare provided password with stored password hash
    // bcrypt.compare handles the hashing comparison securely
    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid username or password.' });
    }

    // If user is a student, fetch additional student profile information
    let studentProfile = null;
    if (user.role === 'student') {
      const [studentRows] = await db.query(
        `SELECT s.*, d.name as department_name, d.code as department_code
         FROM students s
         LEFT JOIN departments d ON s.department_id = d.id
         WHERE s.user_id = ?`,
        [user.id]
      );
      if (studentRows.length) studentProfile = studentRows[0];
    }

    // Create JWT token with user identity
    // Token includes: user ID, role (for authorization), and username
    // Expires in 8 hours (configurable via JWT_EXPIRES_IN env var)
    const token = jwt.sign(
      { id: user.id, role: user.role, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );

    // Log the login activity for audit trail
    logActivity(user.id, 'LOGIN', 'users', user.id, `User ${user.username} logged in`, req.ip);

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        username: user.username,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        studentProfile
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, message: 'Server error during login.' });
  }
};

/**
 * logout() - Log user out
 * 
 * POST /api/auth/logout
 * Requires: Valid JWT token (authenticated)
 * 
 * Action: Logs the logout activity for security tracking
 * Note: Frontend removes token from localStorage
 */
const logout = async (req, res) => {
  try {
    logActivity(req.user.id, 'LOGOUT', 'users', req.user.id, `User ${req.user.username} logged out`, req.ip);
    res.json({ success: true, message: 'Logged out successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * getMe() - Get current authenticated user's profile
 * 
 * GET /api/auth/me
 * Requires: Valid JWT token (authenticated)
 * 
 * Returns: User information including role and student profile (if applicable)
 */
const getMe = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, username, email, full_name, role, created_at FROM users WHERE id = ?',
      [req.user.id]
    );

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    // If student, also fetch student profile and department information
    let studentProfile = null;
    if (rows[0].role === 'student') {
      const [studentRows] = await db.query(
        `SELECT s.*, d.name as department_name, d.code as department_code
         FROM students s
         LEFT JOIN departments d ON s.department_id = d.id
         WHERE s.user_id = ?`,
        [req.user.id]
      );
      if (studentRows.length) studentProfile = studentRows[0];
    }

    res.json({ success: true, user: { ...rows[0], studentProfile } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * changePassword() - Change user password
 * 
 * PUT /api/auth/change-password
 * Requires: Valid JWT token (authenticated)
 * 
 * Validation:
 * - Verify current password is correct
 * - Ensure new password is at least 6 characters
 * 
 * Process:
 * 1. Hash new password with bcrypt
 * 2. Update database
 * 3. Log the change for security audit
 */
const changePassword = async (req, res) => {
  try {
    const { current_password, new_password } = req.body;

    if (!current_password || !new_password) {
      return res.status(400).json({ success: false, message: 'Both current and new password are required.' });
    }

    if (new_password.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters.' });
    }

    // Fetch current password hash for verification
    const [rows] = await db.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
    // Verify current password matches the stored hash
    const isMatch = await bcrypt.compare(current_password, rows[0].password_hash);

    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    }

    // Hash the new password using bcrypt (10 salt rounds for security)
    const hash = await bcrypt.hash(new_password, 10);
    await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [hash, req.user.id]);

    logActivity(req.user.id, 'CHANGE_PASSWORD', 'users', req.user.id, 'Password changed', req.ip);

    res.json({ success: true, message: 'Password changed successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * updateProfile() - Update user profile information
 * 
 * PUT /api/auth/profile
 * Requires: Valid JWT token (authenticated)
 * 
 * Updates: full_name, email, phone (for students)
 */
const updateProfile = async (req, res) => {
  try {
    const { full_name, email, phone } = req.body;
    if (!full_name || !full_name.trim()) {
      return res.status(400).json({ success: false, message: 'Full name is required.' });
    }
    // Update user profile in users table
    await db.query(
      'UPDATE users SET full_name=?, email=? WHERE id=?',
      [full_name.trim(), email || null, req.user.id]
    );
    // If student role, also update phone in students table
    if (req.user.role === 'student' && phone !== undefined) {
      await db.query('UPDATE students SET phone=? WHERE user_id=?', [phone || null, req.user.id]);
    }
    logActivity(req.user.id, 'UPDATE_PROFILE', 'users', req.user.id, 'Profile updated', req.ip);
    res.json({ success: true, message: 'Profile updated successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * forgotPassword() - Handle password reset request
 * 
 * POST /api/auth/forgot-password
 * 
 * Process:
 * 1. Verify user exists
 * 2. Generate temporary password
 * 3. Log password reset request for admin review
 * 4. Return success (admin must approve before password is reset)
 */
const forgotPassword = async (req, res) => {
  try {
    const { username } = req.body;

    if (!username) {
      return res.status(400).json({ success: false, message: 'Username is required.' });
    }

    // Verify user exists
    const [rows] = await db.query(
      'SELECT id, username, full_name FROM users WHERE username = ? AND is_active = TRUE',
      [username.trim()]
    );

    if (!rows.length) {
      return res.status(404).json({ 
        success: false, 
        message: 'No account found with that username.' 
      });
    }

    const user = rows[0];

    // Insert into activity_logs (only columns that exist in DB)
    await db.query(
      'INSERT INTO activity_logs (user_id, action, entity, entity_id, details, ip_address) VALUES (?, ?, ?, ?, ?, ?)',
      [user.id, 'PASSWORD_RESET_REQUEST', 'users', user.id, `Password reset requested for ${user.username}`, req.ip || null]
    );

    res.json({ 
      success: true, 
      message: 'Password reset request submitted. An administrator will contact you shortly.' 
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ success: false, message: 'Server error processing request.' });
  }
};

module.exports = { login, logout, getMe, changePassword, updateProfile, forgotPassword };

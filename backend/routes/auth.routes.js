/**
 * Authentication Routes
 * ======================
 * Defines all authentication-related API endpoints
 * 
 * Endpoints:
 * - POST /login - User authentication with credentials
 * - POST /forgot-password - Request password reset
 * - POST /logout - End user session
 * - GET /me - Get current user profile
 * - PUT /change-password - Change user password
 * - PUT /profile - Update user profile
 * 
 * Middleware:
 * - authenticate: Required for endpoints that need user session
 * - validateRequest: Validates request body against rules
 */

const express = require('express');
const { body } = require('express-validator'); // For request validation rules
const router = express.Router();
const { login, logout, getMe, changePassword, updateProfile, forgotPassword } = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth.middleware'); // JWT verification
const { validateRequest } = require('../middleware/validation.middleware'); // Request validation

/**
 * POST /api/auth/login
 * Login with username and password
 * 
 * Body validation:
 * - username: Required string
 * - password: Required string
 * 
 * Returns: JWT token and user info
 */
router.post(
  '/login',
  [
    body('username').trim().notEmpty().withMessage('Username is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  validateRequest, // Check validation rules
  login
);

/**
 * POST /api/auth/forgot-password
 * Request password reset
 * 
 * Body validation:
 * - username: Required string (identifies user)
 * 
 * Returns: Success message (actual reset handled by admin)
 */
router.post(
  '/forgot-password',
  [body('username').trim().notEmpty().withMessage('Username is required.')],
  validateRequest,
  forgotPassword
);

/**
 * POST /api/auth/logout
 * End user session
 * 
 * Requires: Valid JWT token (authenticate middleware)
 * Returns: Success message
 */
router.post('/logout', authenticate, logout);

/**
 * GET /api/auth/me
 * Get current authenticated user's profile
 * 
 * Requires: Valid JWT token (authenticate middleware)
 * Returns: User object with id, username, role, email
 */
router.get('/me', authenticate, getMe);

/**
 * PUT /api/auth/change-password
 * Change user password
 * 
 * Requires: Valid JWT token (authenticate middleware)
 * 
 * Body validation:
 * - current_password: Required string (verified against stored hash)
 * - new_password: Minimum 6 characters
 * 
 * Returns: Success message
 */
router.put(
  '/change-password',
  authenticate,
  [
    body('current_password').notEmpty().withMessage('Current password is required.'),
    body('new_password').isLength({ min: 6 }).withMessage('New password must be at least 6 characters.'),
  ],
  validateRequest,
  changePassword
);

/**
 * PUT /api/auth/profile
 * Update user profile information
 * 
 * Requires: Valid JWT token (authenticate middleware)
 * 
 * Body validation:
 * - full_name: Required string
 * 
 * Optional: email, phone
 * 
 * Returns: Success message
 */
router.put(
  '/profile',
  authenticate,
  [body('full_name').trim().notEmpty().withMessage('Full name is required.')],
  validateRequest,
  updateProfile
);

module.exports = router;

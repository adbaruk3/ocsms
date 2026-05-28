const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const { 
  getAllUsers, createUser, updateUser, resetPassword, 
  getActivityLogs, deleteUser, getPasswordResetRequests, deletePasswordResetRequest,
  getDeactivatedStudents, reactivateStudent
} = require('../controllers/admin.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const { validateRequest } = require('../middleware/validation.middleware');

const validRoles = ['admin', 'registrar', 'faculty_officer', 'cost_officer', 'revenue_officer', 'alumni_officer'];

router.get('/users', authenticate, authorize('admin'), getAllUsers);
router.post(
  '/users',
  authenticate,
  authorize('admin'),
  [
    body('username').trim().notEmpty().withMessage('Username is required.'),
    body('full_name').trim().notEmpty().withMessage('Full name is required.'),
    body('role').trim().isIn(validRoles).withMessage('Invalid role.'),
    body('email').optional({ checkFalsy: true }).isEmail().withMessage('Valid email is required.'),
    body('department_ids').optional().isArray().withMessage('Department IDs must be an array.'),
  ],
  validateRequest,
  createUser
);
router.put(
  '/users/:id',
  authenticate,
  authorize('admin'),
  [
    body('full_name').trim().notEmpty().withMessage('Full name is required.'),
    body('role').trim().isIn(validRoles).withMessage('Invalid role.'),
    body('email').optional().isEmail().withMessage('Valid email is required.'),
    body('department_ids').optional().isArray().withMessage('Department IDs must be an array.'),
  ],
  validateRequest,
  updateUser
);
router.put('/users/:id/reset-password', authenticate, authorize('admin'), resetPassword);
router.delete('/users/:id', authenticate, authorize('admin'), deleteUser);
router.get('/logs', authenticate, authorize('admin'), getActivityLogs);
router.get('/password-reset-requests', authenticate, authorize('admin'), getPasswordResetRequests);
router.delete('/password-reset-requests/:id', authenticate, authorize('admin'), deletePasswordResetRequest);

// Deactivated students (admin only)
router.get('/deactivated-students', authenticate, authorize('admin'), getDeactivatedStudents);
router.put('/deactivated-students/:studentId/reactivate', authenticate, authorize('admin'), reactivateStudent);

module.exports = router;

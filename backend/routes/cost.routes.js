/**
 * Cost Routes
 * ============
 * Defines cost assignment and cost structure endpoints
 * 
 * Role-Based Access:
 * - cost_officer: Create and assign costs
 * - admin: Full access to cost management
 * - revenue_officer: View-only access to costs
 * 
 * Endpoints:
 * - POST /structure - Create department cost structure
 * - POST /assign - Assign costs to verified agreement
 * - GET / - Get all cost structures
 * - GET /verified-agreements - Get ready-to-cost agreements
 * - PUT /:id - Update cost details
 */

const express = require('express');
const { body } = require('express-validator'); // For validation rules
const router = express.Router();
const { assignCost, updateCost, getAllCosts, createCostStructure, getVerifiedAgreements, getDepartments, getAssignedCosts } = require('../controllers/cost.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware'); // JWT & RBAC
const { validateRequest } = require('../middleware/validation.middleware');

/**
 * GET /api/costs/departments
 * Get list of departments for cost structure creation
 * 
 * Requires: Authenticated user
 * Returns: Array of departments
 */
router.get('/departments', authenticate, getDepartments);

/**
 * POST /api/costs/structure
 * Create department-level cost structure
 * 
 * Requires: cost_officer or admin role
 * 
 * Body validation:
 * - department_id: Required
 * - academic_year: Format YYYY/YY (e.g., 2024/25)
 * - education_fee: Non-negative number
 * - food_fee: Non-negative number
 * - dormitory_fee: Non-negative number
 * - exit_exam_fee: Non-negative number
 * 
 * Used by: Faculty/Cost officers to set fees for academic year
 */
router.post(
  '/structure',
  authenticate,
  authorize('cost_officer', 'admin'),
  [
    body('department_id').notEmpty().withMessage('Department is required.'),
    body('academic_year').trim().matches(/^\d{4}\/\d{2}$/).withMessage('Academic year must be in YYYY/YY format.'),
    body('education_fee').isFloat({ min: 0 }).withMessage('Education fee must be a non-negative number.'),
    body('food_fee').isFloat({ min: 0 }).withMessage('Food fee must be a non-negative number.'),
    body('dormitory_fee').isFloat({ min: 0 }).withMessage('Dormitory fee must be a non-negative number.'),
    body('exit_exam_fee').isFloat({ min: 0 }).withMessage('Exit exam fee must be a non-negative number.'),
  ],
  validateRequest,
  createCostStructure
);

/**
 * POST /api/costs/assign
 * CRITICAL: Assign costs to a VERIFIED agreement
 * 
 * Requires: cost_officer or admin role
 * 
 * Body validation:
 * - agreement_id: Required
 * - education_fee: Non-negative number
 * - food_fee: Non-negative number
 * - dormitory_fee: Non-negative number
 * - exit_exam_fee: Non-negative number
 * 
 * Process:
 * 1. Verify agreement exists and is VERIFIED status
 * 2. Calculate total cost from all fees
 * 3. Update agreement with costs and mark as APPROVED
 * 4. Student can now pay (revenue officer records payment)
 * 
 * Used by: Cost officers to assign fees to students
 */
router.post(
  '/assign',
  authenticate,
  authorize('cost_officer', 'admin'),
  [
    body('agreement_id').notEmpty().withMessage('Agreement ID is required.'),
    body('education_fee').isFloat({ min: 0 }).withMessage('Education fee must be a non-negative number.'),
    body('food_fee').isFloat({ min: 0 }).withMessage('Food fee must be a non-negative number.'),
    body('dormitory_fee').isFloat({ min: 0 }).withMessage('Dormitory fee must be a non-negative number.'),
    body('exit_exam_fee').isFloat({ min: 0 }).withMessage('Exit exam fee must be a non-negative number.'),
  ],
  validateRequest,
  assignCost
);

/**
 * GET /api/costs
 * Get all cost structures with pagination and search
 * 
 * Requires: cost_officer, admin, or revenue_officer role
 * Query params: search, page, limit
 * Returns: Array of cost structures
 */
router.get('/', authenticate, authorize('cost_officer', 'admin', 'revenue_officer'), getAllCosts);

/**
 * GET /api/costs/verified-agreements
 * Get agreements that passed faculty review (ready for cost assignment)
 * 
 * Requires: cost_officer or admin role
 * Returns: Agreements in VERIFIED status
 */
router.get('/verified-agreements', authenticate, authorize('cost_officer', 'admin'), getVerifiedAgreements);

/**
 * GET /api/costs/assigned
 * Get agreements with costs already assigned
 * 
 * Requires: cost_officer or admin role
 * Returns: Agreements in APPROVED status
 */
router.get('/assigned', authenticate, authorize('cost_officer', 'admin'), getAssignedCosts);

/**
 * PUT /api/costs/:id
 * Update cost details for an agreement
 * 
 * Requires: cost_officer or admin role
 * 
 * Body validation:
 * - education_fee: Non-negative number
 * - food_fee: Non-negative number
 * - dormitory_fee: Non-negative number
 * - exit_exam_fee: Non-negative number
 */
router.put(
  '/:id',
  authenticate,
  authorize('cost_officer', 'admin'),
  [
    body('education_fee').isFloat({ min: 0 }).withMessage('Education fee must be a non-negative number.'),
    body('food_fee').isFloat({ min: 0 }).withMessage('Food fee must be a non-negative number.'),
    body('dormitory_fee').isFloat({ min: 0 }).withMessage('Dormitory fee must be a non-negative number.'),
    body('exit_exam_fee').isFloat({ min: 0 }).withMessage('Exit exam fee must be a non-negative number.'),
  ],
  validateRequest,
  updateCost
);

module.exports = router;

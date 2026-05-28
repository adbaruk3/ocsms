/**
 * Payment Routes
 * ===============
 * Defines payment recording and tracking endpoints
 * 
 * CRITICAL: FULL PAYMENT ONLY
 * ============================
 * Students MUST pay the COMPLETE total_cost amount
 * - Partial payments are REJECTED
 * - Payment amount must exactly equal total_cost
 * - Ensures fair cost-sharing among participants
 * 
 * Role-Based Access:
 * - revenue_officer: Record and view payments
 * - admin: Full access to payment data
 * - cost_officer: View-only access
 * 
 * Endpoints:
 * - POST / - Record full payment
 * - GET / - Get all payments
 * - GET /unpaid - Get agreements awaiting payment
 * - GET /student/:studentId - Get payments for specific student
 */

const express = require('express');
const { body } = require('express-validator'); // For request validation
const router = express.Router();
const { recordPayment, getAllPayments, getUnpaidStudents, getPaymentByStudent } = require('../controllers/payment.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware'); // JWT & RBAC
const { validateRequest } = require('../middleware/validation.middleware');

/**
 * POST /api/payments
 * CRITICAL: Record FULL payment for an approved agreement
 * 
 * Requires: revenue_officer role
 * 
 * Body validation:
 * - agreement_id: Required ID of the cost agreement
 * - receipt_number: Required unique receipt identifier
 * - payment_date: Optional ISO date (defaults to today)
 * - amount_paid: Optional (defaults to total_cost, must equal total)
 * 
 * IMPORTANT BUSINESS RULES:
 * 1. Agreement must be in APPROVED status (costs already assigned)
 * 2. Payment amount MUST equal total_cost (FULL PAYMENT ONLY)
 * 3. Receipt number must be unique (no duplicates)
 * 4. Each agreement can only have ONE payment record
 * 5. After payment, student becomes eligible for grade report
 * 
 * Returns: Payment ID and confirmation
 * 
 * Used by: Revenue officers to record student payments
 */
router.post(
  '/',
  authenticate,
  authorize('revenue_officer'),
  [
    body('agreement_id').notEmpty().withMessage('Agreement ID is required.'),
    body('receipt_number').optional().trim(),
    body('payment_date').optional().isISO8601().withMessage('Valid payment date is required.'),
    body('amount_paid').optional().isFloat({ gt: 0 }).withMessage('Amount paid must be greater than zero.'),
  ],
  validateRequest,
  recordPayment
);

/**
 * GET /api/payments
 * Get all payments with pagination and search
 * 
 * Requires: revenue_officer, admin, or cost_officer role
 * Query params: search, page, limit
 * 
 * Returns: List of payments with student and receipt information
 */
router.get('/', authenticate, authorize('revenue_officer', 'admin', 'cost_officer'), getAllPayments);

/**
 * GET /api/payments/unpaid
 * Get agreements awaiting payment (approved but not yet paid)
 * 
 * Requires: revenue_officer or admin role
 * Query params: search, page, limit
 * 
 * Returns: Agreements in APPROVED status with no payment record
 * Used by: Revenue officers to see which students need to pay
 */
router.get('/unpaid', authenticate, authorize('revenue_officer', 'admin'), getUnpaidStudents);

/**
 * GET /api/payments/student/:studentId
 * Get payment history for a specific student
 * 
 * Requires: revenue_officer, admin, or cost_officer role
 * Params: studentId - the student's ID
 * 
 * Returns: All payments made by that student
 */
router.get('/student/:studentId', authenticate, authorize('revenue_officer', 'admin', 'cost_officer'), getPaymentByStudent);

module.exports = router;

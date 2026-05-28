const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const {
  submitAgreement, getMyAgreement, getAllAgreements, getAgreementById, verifyAgreement
} = require('../controllers/agreement.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const { validateRequest } = require('../middleware/validation.middleware');

router.post(
  '/',
  authenticate,
  authorize('student'),
  [
    body('payment_mode').trim().notEmpty().withMessage('Payment mode is required.'),
    body('cost_rows').notEmpty().withMessage('Agreement cost details are required.'),
  ],
  validateRequest,
  submitAgreement
);
router.get('/my', authenticate, authorize('student'), getMyAgreement);
router.get('/', authenticate, authorize('faculty_officer', 'cost_officer', 'admin', 'registrar'), getAllAgreements);
router.get('/:id', authenticate, authorize('faculty_officer', 'cost_officer', 'admin'), getAgreementById);
router.put(
  '/:id/verify',
  authenticate,
  authorize('faculty_officer'),
  [
    body('action').trim().notEmpty().withMessage('Action is required.'),
    body('rejection_reason').if(body('action').equals('REJECTED')).trim().notEmpty().withMessage('Rejection reason is required when rejecting.'),
  ],
  validateRequest,
  verifyAgreement
);

module.exports = router;

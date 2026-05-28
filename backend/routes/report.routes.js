const express = require('express');
const router = express.Router();
const { getSummary, getFinancialReport, getUnpaidByDepartment } = require('../controllers/report.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

router.get('/summary', authenticate, authorize('admin', 'cost_officer', 'registrar'), getSummary);
router.get('/financial', authenticate, authorize('cost_officer', 'admin'), getFinancialReport);
router.get('/unpaid/:departmentId', authenticate, authorize('admin', 'cost_officer'), getUnpaidByDepartment);

module.exports = router;

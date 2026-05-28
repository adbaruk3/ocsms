const express = require('express');
const router = express.Router();
const { getPaidStudents, markGradeReportGiven, getGivenReports } = require('../controllers/alumni.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

router.get('/paid-students', authenticate, authorize('alumni_officer', 'admin'), getPaidStudents);
router.put('/grade-report/:studentId', authenticate, authorize('alumni_officer'), markGradeReportGiven);
router.get('/given-reports', authenticate, authorize('alumni_officer', 'admin'), getGivenReports);

module.exports = router;

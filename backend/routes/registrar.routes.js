const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const multer = require('multer');
const {
  uploadStudentList, getAllStudents, createStudent, updateStudent, resetStudentPassword, deleteStudent, clearAllStudents
} = require('../controllers/registrar.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const { validateRequest } = require('../middleware/validation.middleware');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'text/csv',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel'
    ];
    if (!allowedTypes.includes(file.mimetype)) {
      return cb(new Error('Invalid file type. Only CSV and XLSX are accepted.'));
    }
    cb(null, true);
  }
});

router.post('/upload', authenticate, authorize('registrar', 'admin'), upload.single('file'), uploadStudentList);
router.get('/students', authenticate, authorize('registrar', 'admin', 'faculty_officer'), getAllStudents);
router.post(
  '/students',
  authenticate,
  authorize('registrar', 'admin'),
  [
    body('student_id').trim().notEmpty().withMessage('Student ID is required.'),
    body('full_name').trim().notEmpty().withMessage('Full name is required.'),
    body('department_id').notEmpty().withMessage('Department is required.'),
    body('academic_year').trim().matches(/^\d{4}\/\d{2}$/).withMessage('Academic year must be in YYYY/YY format.'),
  ],
  validateRequest,
  createStudent
);
router.delete('/students', authenticate, authorize('registrar', 'admin'), clearAllStudents);
router.put('/students/:id', authenticate, authorize('registrar', 'admin'), updateStudent);
router.put('/students/:id/reset-password', authenticate, authorize('registrar', 'admin'), resetStudentPassword);
router.delete('/students/:id', authenticate, authorize('registrar', 'admin'), deleteStudent);

module.exports = router;

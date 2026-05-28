const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth.middleware');

// GET /api/students/profile - Student views own profile
router.get('/profile', authenticate, authorize('student'), async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT s.*, d.name as department_name, d.code as dept_code,
              u.username, u.email as user_email
       FROM students s
       JOIN users u ON s.user_id = u.id
       LEFT JOIN departments d ON s.department_id = d.id
       WHERE s.user_id = ?`,
      [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Profile not found.' });
    res.json({ success: true, profile: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// GET /api/students/:id - Get student by DB id (staff use)
router.get('/:id', authenticate, authorize('faculty_officer', 'cost_officer', 'revenue_officer', 'admin', 'registrar', 'alumni_officer'), async (req, res) => {
  try {
    let query = `SELECT s.*, d.name as department_name, d.code as dept_code,
              u.username, u.email as user_email, u.is_active,
              ca.status as agreement_status, ca.id as agreement_id,
              ca.total_cost, p.id as payment_id, p.amount_paid
       FROM students s
       JOIN users u ON s.user_id = u.id
       LEFT JOIN departments d ON s.department_id = d.id
       LEFT JOIN cost_agreements ca ON s.id = ca.student_id
       LEFT JOIN payments p ON s.id = p.student_id
       WHERE s.id = ?`;
    const params = [req.params.id];

    if (req.user.role === 'faculty_officer') {
      const [deptRows] = await db.query(
        'SELECT department_id FROM user_departments WHERE user_id = ?',
        [req.user.id]
      );
      if (deptRows.length) {
        const deptIds = deptRows.map((r) => r.department_id);
        query += ` AND s.department_id IN (${deptIds.map(() => '?').join(',')})`;
        params.push(...deptIds);
      } else {
        query += ' AND 1=0';
      }
    }

    const [rows] = await db.query(query, params);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Student not found.' });
    res.json({ success: true, student: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

module.exports = router;

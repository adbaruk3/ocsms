const db = require('../config/db');
const { logActivity } = require('../middleware/logger.middleware');

/**
 * GET /api/alumni/paid-students
 */
const getPaidStudents = async (req, res) => {
  try {
    const { search, status } = req.query;
    let whereClause = '1=1';
    const params = [];

    if (search) {
      whereClause += ' AND (s.full_name LIKE ? OR s.student_id LIKE ? OR d.name LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (status) {
      whereClause += ' AND grc.status = ?';
      params.push(status);
    }

    const [rows] = await db.query(
      `SELECT grc.*, s.full_name, s.student_id as student_number,
              d.name as department,
              p.amount_paid, p.payment_date, p.receipt_number,
              u.full_name as given_by_name
       FROM grade_report_clearances grc
       JOIN students s ON grc.student_id = s.id
       LEFT JOIN departments d ON s.department_id = d.id
       JOIN payments p ON grc.payment_id = p.id
       LEFT JOIN users u ON grc.given_by = u.id
       WHERE ${whereClause}
       ORDER BY p.payment_date DESC`,
      params
    );

    res.json({ success: true, students: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * PUT /api/alumni/grade-report/:studentId
 */
const markGradeReportGiven = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const { studentId } = req.params;
    const { notes } = req.body;

    const [rows] = await conn.query(
      'SELECT * FROM grade_report_clearances WHERE student_id = ?',
      [studentId]
    );

    if (!rows.length) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'No clearance record found.' });
    }

    if (rows[0].status === 'GIVEN') {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Grade report already marked as given.' });
    }

    // Mark grade report as given
    await conn.query(
      `UPDATE grade_report_clearances
       SET status = 'GIVEN', given_by = ?, given_at = NOW(), notes = ?
       WHERE student_id = ?`,
      [req.user.id, notes || null, studentId]
    );

    // Disable the student's user account now that clearance is complete
    const [studentRows] = await conn.query(
      'SELECT user_id FROM students WHERE id = ?',
      [studentId]
    );

    if (studentRows.length) {
      await conn.query(
        'UPDATE users SET is_active = FALSE WHERE id = ?',
        [studentRows[0].user_id]
      );
    }

    await conn.commit();

    logActivity(req.user.id, 'GRADE_REPORT_GIVEN', 'grade_report_clearances', studentId,
      `Grade report given for student ${studentId}`, req.ip);
    logActivity(req.user.id, 'STUDENT_ACCOUNT_DEACTIVATED', 'users', studentRows[0]?.user_id,
      `Student account deactivated after grade report issued for student ${studentId}`, req.ip);

    res.json({ success: true, message: 'Grade report marked as given and student account has been deactivated.' });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error.' });
  } finally {
    conn.release();
  }
};

/**
 * GET /api/alumni/given-reports
 */
const getGivenReports = async (req, res) => {
  try {
    const { search } = req.query;
    let whereClause = "grc.status = 'GIVEN'";
    const params = [];

    if (search) {
      whereClause += ' AND (s.full_name LIKE ? OR s.student_id LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    const [rows] = await db.query(
      `SELECT grc.*, s.full_name, s.student_id as student_number,
              d.name as department,
              p.amount_paid, p.payment_date, p.receipt_number,
              u.full_name as given_by_name
       FROM grade_report_clearances grc
       JOIN students s ON grc.student_id = s.id
       LEFT JOIN departments d ON s.department_id = d.id
       JOIN payments p ON grc.payment_id = p.id
       LEFT JOIN users u ON grc.given_by = u.id
       WHERE ${whereClause}
       ORDER BY grc.given_at DESC`,
      params
    );

    res.json({ success: true, reports: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { getPaidStudents, markGradeReportGiven, getGivenReports };

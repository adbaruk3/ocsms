const db = require('../config/db');
const { logActivity } = require('../middleware/logger.middleware');

/**
 * POST /api/agreements - Student submits agreement
 */
const submitAgreement = async (req, res) => {
  try {
    const userId = req.user.id;

    const [studentRows] = await db.query(
      `SELECT s.*, d.name as department_name FROM students s
       LEFT JOIN departments d ON s.department_id = d.id
       WHERE s.user_id = ?`,
      [userId]
    );
    if (!studentRows.length) {
      return res.status(404).json({ success: false, message: 'Student profile not found.' });
    }
    const student = studentRows[0];

    // Check if agreement already exists
    const [existing] = await db.query(
      'SELECT id, status FROM cost_agreements WHERE student_id = ?',
      [student.id]
    );
    if (existing.length && existing[0].status !== 'REJECTED') {
      return res.status(400).json({
        success: false,
        message: `Agreement already submitted. Current status: ${existing[0].status}`
      });
    }

    const {
      parent_name, parent_phone, parent_address,
      sponsor_name, sponsor_phone, sponsor_relation, remarks,
      birth_date, enrollment_year, prev_school, payment_mode,
      cost_rows, special_rows
    } = req.body;

    if (existing.length && existing[0].status === 'REJECTED') {
      await db.query(
        `UPDATE cost_agreements SET
          parent_name=?, parent_phone=?, parent_address=?,
          sponsor_name=?, sponsor_phone=?, sponsor_relation=?,
          remarks=?, birth_date=?, enrollment_year=?, prev_school=?, payment_mode=?,
          cost_rows=?, special_rows=?,
          status='PENDING', rejection_reason=NULL,
          verified_by=NULL, verified_at=NULL,
          education_fee=0, food_fee=0, dormitory_fee=0, exit_exam_fee=500, total_cost=0,
          cost_structure_id=NULL, submitted_at=NOW()
        WHERE student_id=?`,
        [parent_name || null, parent_phone || null, parent_address || null,
         sponsor_name || null, sponsor_phone || null, sponsor_relation || null,
         remarks || null, birth_date || null, enrollment_year || null,
         prev_school || null, payment_mode || null,
         cost_rows || null, special_rows || null, student.id]
      );
      logActivity(userId, 'RESUBMIT_AGREEMENT', 'cost_agreements', existing[0].id, 'Agreement resubmitted', req.ip);
      return res.json({ success: true, message: 'Agreement resubmitted successfully.' });
    }

    const [result] = await db.query(
      `INSERT INTO cost_agreements
        (student_id, parent_name, parent_phone, parent_address,
         sponsor_name, sponsor_phone, sponsor_relation, remarks,
         birth_date, enrollment_year, prev_school, payment_mode,
         cost_rows, special_rows,
         status, exit_exam_fee, submitted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', 500, NOW())`,
      [student.id, parent_name || null, parent_phone || null, parent_address || null,
       sponsor_name || null, sponsor_phone || null, sponsor_relation || null, remarks || null,
       birth_date || null, enrollment_year || null, prev_school || null, payment_mode || null,
       cost_rows || null, special_rows || null]
    );

    logActivity(userId, 'SUBMIT_AGREEMENT', 'cost_agreements', result.insertId, 'Agreement submitted', req.ip);
    res.status(201).json({ success: true, message: 'Agreement submitted successfully.', id: result.insertId });
  } catch (err) {
    console.error('Submit agreement error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * GET /api/agreements/my - Student views own agreement
 */
const getMyAgreement = async (req, res) => {
  try {
    const [studentRows] = await db.query('SELECT id FROM students WHERE user_id = ?', [req.user.id]);
    if (!studentRows.length) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    const [rows] = await db.query(
      `SELECT ca.*,
              p.id as payment_id, p.amount_paid, p.payment_date, p.receipt_number,
              grc.status as grade_report_status
       FROM cost_agreements ca
       LEFT JOIN payments p ON ca.student_id = p.student_id
       LEFT JOIN grade_report_clearances grc ON ca.student_id = grc.student_id
       WHERE ca.student_id = ?`,
      [studentRows[0].id]
    );

    if (!rows.length) {
      return res.json({ success: true, agreement: null });
    }

    res.json({ success: true, agreement: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * GET /api/agreements - Faculty/Cost officer views all agreements
 */
const getAllAgreements = async (req, res) => {
  try {
    const { status, search, department, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '1=1';
    const params = [];

    if (status) {
      whereClause += ' AND ca.status = ?';
      params.push(status);
    }

    if (department) {
      whereClause += ' AND d.name = ?';
      params.push(department);
    }

    if (search) {
      whereClause += ' AND (s.full_name LIKE ? OR s.student_id LIKE ? OR d.name LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    // Faculty officers only see agreements from their assigned departments
    if (req.user.role === 'faculty_officer') {
      const [deptRows] = await db.query(
        'SELECT department_id FROM user_departments WHERE user_id = ?',
        [req.user.id]
      );
      if (deptRows.length) {
        const deptIds = deptRows.map(r => r.department_id);
        whereClause += ` AND s.department_id IN (${deptIds.map(() => '?').join(',')})`;
        params.push(...deptIds);
      } else {
        // No departments assigned — show nothing
        whereClause += ' AND 1=0';
      }
    }

    const [rows] = await db.query(
      `SELECT ca.*, s.full_name, s.student_id as student_number,
              s.first_name, s.father_name, s.grandfather_name,
              s.gender, s.faculty, s.year_of_graduation,
              s.year_of_study, s.enrollment_type,
              d.name as department, d.code as dept_code,
              u.full_name as verified_by_name
       FROM cost_agreements ca
       JOIN students s ON ca.student_id = s.id
       LEFT JOIN departments d ON s.department_id = d.id
       LEFT JOIN users u ON ca.verified_by = u.id
       WHERE ${whereClause}
       ORDER BY ca.submitted_at DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );

    const [countRows] = await db.query(
      `SELECT COUNT(*) as total FROM cost_agreements ca
       JOIN students s ON ca.student_id = s.id
       LEFT JOIN departments d ON s.department_id = d.id
       WHERE ${whereClause}`,
      params
    );

    res.json({
      success: true,
      agreements: rows,
      pagination: {
        total: countRows[0].total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(countRows[0].total / limit)
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * GET /api/agreements/:id
 */
const getAgreementById = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT ca.*, s.full_name, s.student_id as student_number,
              s.first_name, s.father_name, s.grandfather_name,
              s.gender, s.faculty, s.year_of_graduation,
              s.year_of_study, s.enrollment_type,
              d.name as department,
              u.full_name as verified_by_name
       FROM cost_agreements ca
       JOIN students s ON ca.student_id = s.id
       LEFT JOIN departments d ON s.department_id = d.id
       LEFT JOIN users u ON ca.verified_by = u.id
       WHERE ca.id = ?`,
      [req.params.id]
    );

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Agreement not found.' });
    }

    res.json({ success: true, agreement: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * PUT /api/agreements/:id/verify - Faculty officer verifies
 */
const verifyAgreement = async (req, res) => {
  try {
    const { action, rejection_reason } = req.body;
    const agreementId = req.params.id;

    if (!['VERIFIED', 'REJECTED'].includes(action)) {
      return res.status(400).json({ success: false, message: 'Action must be VERIFIED or REJECTED.' });
    }

    if (action === 'REJECTED' && !rejection_reason) {
      return res.status(400).json({ success: false, message: 'Rejection reason is required.' });
    }

    const [existing] = await db.query(
      `SELECT ca.*, s.department_id
       FROM cost_agreements ca
       JOIN students s ON ca.student_id = s.id
       WHERE ca.id = ?`,
      [agreementId]
    );
    if (!existing.length) {
      return res.status(404).json({ success: false, message: 'Agreement not found.' });
    }

    if (existing[0].status !== 'PENDING') {
      return res.status(400).json({ success: false, message: `Cannot verify agreement with status: ${existing[0].status}` });
    }

    if (req.user.role === 'faculty_officer') {
      const [deptRows] = await db.query(
        'SELECT department_id FROM user_departments WHERE user_id = ?',
        [req.user.id]
      );
      const allowedDepartments = deptRows.map(r => r.department_id);
      if (!allowedDepartments.includes(existing[0].department_id)) {
        return res.status(403).json({ success: false, message: 'You are not authorized to verify agreements for this department.' });
      }
    }

    await db.query(
      `UPDATE cost_agreements
       SET status = ?, rejection_reason = ?, verified_by = ?, verified_at = NOW()
       WHERE id = ?`,
      [action, action === 'REJECTED' ? rejection_reason : null, req.user.id, agreementId]
    );

    logActivity(req.user.id, `AGREEMENT_${action}`, 'cost_agreements', agreementId,
      `Agreement ${action} by faculty officer`, req.ip);

    res.json({ success: true, message: `Agreement ${action.toLowerCase()} successfully.` });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { submitAgreement, getMyAgreement, getAllAgreements, getAgreementById, verifyAgreement };

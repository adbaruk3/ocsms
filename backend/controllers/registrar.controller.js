const bcrypt = require('bcryptjs');
const xlsx = require('xlsx');
const db = require('../config/db');
const { logActivity } = require('../middleware/logger.middleware');

/**
 * POST /api/registrar/upload - Upload student list from Excel
 */
const uploadStudentList = async (req, res) => {
  const conn = await db.getConnection();
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded.' });
    }

    const allowedTypes = [
      'text/csv',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel'
    ];

    if (!allowedTypes.includes(req.file.mimetype)) {
      return res.status(400).json({ success: false, message: 'Invalid file type. Only CSV and XLSX are accepted.' });
    }

    let workbook;
    try {
      workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    } catch (fileError) {
      return res.status(400).json({ success: false, message: 'The uploaded file appears to be corrupted or invalid.' });
    }

    if (!workbook.SheetNames.length) {
      return res.status(400).json({ success: false, message: 'The uploaded file contains no sheets.' });
    }

    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(sheet);

    if (!data.length) {
      return res.status(400).json({ success: false, message: 'Excel file is empty.' });
    }

    // Load departments for lookup
    const [depts] = await conn.query('SELECT id, name, code FROM departments');
    const deptMap = {};
    depts.forEach(d => {
      deptMap[d.name.toLowerCase()] = d.id;
      deptMap[d.code.toLowerCase()] = d.id;
    });

    await conn.beginTransaction();

    const results = { created: 0, skipped: 0, errors: [] };

    for (const row of data) {
      try {
      const studentId = String(row['student_id'] || row['Student ID'] || row['StudentID'] || '').trim();
        const firstName = String(row['first_name'] || row['First Name'] || '').trim();
        const fatherName = String(row['father_name'] || row['Father Name'] || '').trim();
        const grandfatherName = String(row['grandfather_name'] || row['Grandfather Name'] || '').trim();
        const fullName = [firstName, fatherName, grandfatherName].filter(Boolean).join(' ') ||
          String(row['full_name'] || row['Full Name'] || '').trim();
        const gender = String(row['gender'] || row['Gender'] || 'Male').trim();
        const deptRaw = String(row['department_name'] || row['Department'] || row['department'] || '').trim();
        const deptCode = String(row['department_code'] || row['Department Code'] || '').trim().toUpperCase();
        const faculty = String(row['faculty'] || row['Faculty'] || '').trim();
        const enrollmentType = String(row['enrollment_type'] || row['Program'] || 'Regular').trim();
        const yearOfGraduation = parseInt(row['year_of_graduation'] || row['Year of Graduation'] || 0) || null;
        const yearOfStudy = parseInt(row['year_of_study'] || row['Year'] || 1);
        const academicYear = String(row['academic_year'] || row['Academic Year'] || '2026/27').trim();
        const phone = String(row['phone'] || row['Phone'] || '').trim();
        const email = String(row['email'] || row['Email'] || '').trim();

        if (!studentId || !firstName) {
          results.errors.push(`Row skipped: missing student_id or first_name`);
          results.skipped++;
          continue;
        }

        if (!/^\d{4}\/\d{2}$/.test(academicYear)) {
          results.errors.push(`Row skipped (${studentId}): Invalid academic year format: ${academicYear}`);
          results.skipped++;
          continue;
        }

        // Resolve department by name or code
        let deptId = deptMap[deptRaw.toLowerCase()] || deptMap[deptCode.toLowerCase()];
        if (!deptId) {
          results.errors.push(`Row skipped (${studentId}): Department "${deptRaw || deptCode}" not found`);
          results.skipped++;
          continue;
        }

        // Check if student already exists — update instead of skip
        const [existing] = await conn.query('SELECT id, user_id FROM students WHERE student_id = ?', [studentId]);
        if (existing.length) {
          // Update existing student
          await conn.query(
            `UPDATE students SET first_name=?, father_name=?, grandfather_name=?, full_name=?,
             gender=?, faculty=?, department_id=?, year_of_graduation=?, enrollment_type=?,
             year_of_study=?, academic_year=?, phone=?, email=? WHERE student_id=?`,
            [firstName || fullName.split(' ')[0],
             fatherName || fullName.split(' ')[1] || '',
             grandfatherName || fullName.split(' ')[2] || '',
             fullName, gender, faculty || null, deptId,
             yearOfGraduation, enrollmentType, yearOfStudy,
             academicYear, phone || null, email || null, studentId]
          );
          results.skipped++;
          continue;
        }

        const username = studentId.toLowerCase();
        const defaultPassword = `BDU@${studentId}`;
        const hash = await bcrypt.hash(defaultPassword, 8);

        const [userResult] = await conn.query(
          'INSERT INTO users (username, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
          [username, email || null, hash, fullName, 'student']
        );

        await conn.query(
          `INSERT INTO students
           (user_id, student_id, first_name, father_name, grandfather_name, full_name,
            gender, faculty, department_id, year_of_study, academic_year, enrollment_type, phone, email, year_of_graduation)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [userResult.insertId, studentId,
           firstName || fullName.split(' ')[0],
           fatherName || fullName.split(' ')[1] || '',
           grandfatherName || fullName.split(' ')[2] || '',
           fullName, gender, faculty || null, deptId,
           yearOfStudy, academicYear, enrollmentType,
           phone || null, email || null, yearOfGraduation]
        );

        results.created++;
      } catch (rowErr) {
        results.errors.push(`Error processing row: ${rowErr.message}`);
        results.skipped++;
      }
    }

    await conn.commit();

    logActivity(req.user.id, 'UPLOAD_STUDENTS', 'students', null,
      `Uploaded ${results.created} students from Excel`, req.ip);

    res.json({
      success: true,
      message: `Upload complete. Created: ${results.created}, Updated: ${results.skipped}, Errors: ${results.errors.length}`,
      results
    });
  } catch (err) {
    await conn.rollback();
    console.error('Upload error:', err);
    res.status(500).json({ success: false, message: 'Server error during upload.' });
  } finally {
    conn.release();
  }
};

/**
 * GET /api/registrar/students
 */
const getAllStudents = async (req, res) => {
  try {
    const { search, department, status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '1=1';
    const params = [];

    if (search) {
      whereClause += ' AND (s.full_name LIKE ? OR s.student_id LIKE ? OR d.name LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (department) {
      whereClause += ' AND s.department_id = ?';
      params.push(department);
    }

    if (status) {
      whereClause += ' AND ca.status = ?';
      params.push(status);
    }

    if (req.user.role === 'faculty_officer') {
      const [deptRows] = await db.query(
        'SELECT department_id FROM user_departments WHERE user_id = ?',
        [req.user.id]
      );
      if (deptRows.length) {
        const deptIds = deptRows.map((r) => r.department_id);
        whereClause += ` AND s.department_id IN (${deptIds.map(() => '?').join(',')})`;
        params.push(...deptIds);
      } else {
        whereClause += ' AND 1=0';
      }
    }

    const [rows] = await db.query(
      `SELECT s.*, d.name as department_name, d.code as dept_code,
              u.username, u.email as user_email, u.is_active,
              ca.status as agreement_status,
              p.id as payment_id
       FROM students s
       JOIN users u ON s.user_id = u.id
       LEFT JOIN departments d ON s.department_id = d.id
       LEFT JOIN cost_agreements ca ON s.id = ca.student_id
       LEFT JOIN payments p ON s.id = p.student_id
       WHERE ${whereClause}
       ORDER BY s.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );

    const [countRows] = await db.query(
      `SELECT COUNT(DISTINCT s.id) as total FROM students s
       JOIN users u ON s.user_id = u.id
       LEFT JOIN departments d ON s.department_id = d.id
       LEFT JOIN cost_agreements ca ON s.id = ca.student_id
       WHERE ${whereClause}`,
      params
    );

    res.json({
      success: true,
      students: rows,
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
 * POST /api/registrar/students - Create single student
 */
const createStudent = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const {
      student_id, full_name, first_name, father_name, grandfather_name,
      gender, department_id, faculty, enrollment_type, year_of_study,
      academic_year, phone, email
    } = req.body;

    if (!student_id || !full_name || !department_id) {
      return res.status(400).json({ success: false, message: 'student_id, full_name, and department_id are required.' });
    }

    const [deptRows] = await conn.query('SELECT id FROM departments WHERE id = ?', [department_id]);
    if (!deptRows.length) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Department not found.' });
    }

    if (academic_year && !/^\d{4}\/\d{2}$/.test(academic_year)) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Academic year must be in YYYY/YY format.' });
    }

    const [existing] = await conn.query('SELECT id FROM students WHERE student_id = ?', [student_id]);
    if (existing.length) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Student ID already exists.' });
    }

    const username = student_id.toLowerCase();
    const defaultPassword = `BDU@${student_id}`;
    const hash = await bcrypt.hash(defaultPassword, 10);

    const [userResult] = await conn.query(
      'INSERT INTO users (username, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
      [username, email || null, hash, full_name, 'student']
    );

    const [studentResult] = await conn.query(
      `INSERT INTO students
       (user_id, student_id, first_name, father_name, grandfather_name, full_name,
        gender, faculty, department_id, year_of_study, academic_year, enrollment_type, phone, email)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userResult.insertId, student_id,
       first_name || full_name.split(' ')[0],
       father_name || full_name.split(' ')[1] || '',
       grandfather_name || full_name.split(' ')[2] || '',
       full_name, gender || 'Male', faculty || null, department_id,
       year_of_study || 1, academic_year || '2026/27',
       enrollment_type || 'Regular', phone || null, email || null]
    );

    await conn.commit();

    logActivity(req.user.id, 'CREATE_STUDENT', 'students', studentResult.insertId,
      `Created student ${student_id}`, req.ip);

    res.status(201).json({
      success: true,
      message: 'Student created successfully.',
      id: studentResult.insertId,
      credentials: { username, password: defaultPassword }
    });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: 'Server error.' });
  } finally {
    conn.release();
  }
};

/**
 * PUT /api/registrar/students/:id
 */
const updateStudent = async (req, res) => {
  try {
    const {
      full_name, first_name, father_name, grandfather_name,
      gender, faculty, department_id, enrollment_type,
      year_of_study, phone, email, is_active
    } = req.body;
    const studentId = req.params.id;

    const [studentRows] = await db.query('SELECT user_id FROM students WHERE id = ?', [studentId]);
    if (!studentRows.length) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    await db.query(
      `UPDATE students SET full_name=?, first_name=?, father_name=?, grandfather_name=?,
       gender=?, faculty=?, department_id=?, enrollment_type=?, year_of_study=?, phone=?, email=?
       WHERE id=?`,
      [full_name, first_name, father_name, grandfather_name,
       gender, faculty, department_id, enrollment_type, year_of_study, phone, email, studentId]
    );

    if (is_active !== undefined) {
      await db.query('UPDATE users SET is_active=? WHERE id=?', [is_active, studentRows[0].user_id]);
    }

    logActivity(req.user.id, 'UPDATE_STUDENT', 'students', studentId, `Updated student ${studentId}`, req.ip);

    res.json({ success: true, message: 'Student updated successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * PUT /api/registrar/students/:id/reset-password
 */
const resetStudentPassword = async (req, res) => {
  try {
    const studentId = req.params.id;
    const [studentRows] = await db.query(
      'SELECT s.user_id, s.student_id FROM students s WHERE s.id = ?',
      [studentId]
    );

    if (!studentRows.length) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    const defaultPassword = `BDU@${studentRows[0].student_id}`;
    const hash = await bcrypt.hash(defaultPassword, 10);

    await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [hash, studentRows[0].user_id]);

    logActivity(req.user.id, 'RESET_STUDENT_PASSWORD', 'students', studentId,
      `Password reset for student ${studentId}`, req.ip);

    res.json({ success: true, message: 'Password reset successfully.', temporary_password: defaultPassword });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * DELETE /api/registrar/students/:id
 */
const deleteStudent = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const studentId = req.params.id;

    const [studentRows] = await conn.query(
      'SELECT s.user_id, s.student_id FROM students s WHERE s.id = ?', [studentId]
    );
    if (!studentRows.length) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    // Check if student has payments — prevent deletion
    const [payments] = await conn.query(
      'SELECT id FROM payments WHERE student_id = ?', [studentId]
    );
    if (payments.length) {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        message: 'Cannot delete student with payment records.'
      });
    }

    // Delete student (cascades to cost_agreements, grade_report_clearances)
    await conn.query('DELETE FROM students WHERE id = ?', [studentId]);
    await conn.query('DELETE FROM users WHERE id = ?', [studentRows[0].user_id]);

    await conn.commit();

    logActivity(req.user.id, 'DELETE_STUDENT', 'students', studentId,
      `Deleted student ${studentRows[0].student_id}`, req.ip);

    res.json({ success: true, message: 'Student deleted successfully.' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: 'Server error.' });
  } finally {
    conn.release();
  }
};

/**
 * DELETE /api/registrar/students - Clear ALL students
 */
const clearAllStudents = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    await conn.query('TRUNCATE TABLE activity_logs');
    await conn.query('TRUNCATE TABLE grade_report_clearances');
    await conn.query('TRUNCATE TABLE payments');
    await conn.query('TRUNCATE TABLE cost_structures');
    await conn.query('TRUNCATE TABLE cost_agreements');
    await conn.query('TRUNCATE TABLE students');
    await conn.query('DELETE FROM users WHERE role = ?', ['student']);
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');
    await conn.commit();

    logActivity(req.user.id, 'CLEAR_ALL_STUDENTS', 'students', null,
      'Cleared all students from the system', req.ip);

    res.json({ success: true, message: 'All students cleared successfully.' });
  } catch (err) {
    await conn.rollback();
    console.error('Clear students error:', err);
    res.status(500).json({ success: false, message: 'Failed to clear students.' });
  } finally {
    conn.release();
  }
};

module.exports = { uploadStudentList, getAllStudents, createStudent, updateStudent, resetStudentPassword, deleteStudent, clearAllStudents };

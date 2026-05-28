const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { logActivity } = require('../middleware/logger.middleware');

/**
 * GET /api/admin/users
 */
const getAllUsers = async (req, res) => {
  try {
    const { role, search, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = "u.role != 'student'";
    const params = [];

    if (role) {
      whereClause += ' AND u.role = ?';
      params.push(role);
    }

    if (search) {
      whereClause += ' AND (u.full_name LIKE ? OR u.username LIKE ? OR u.email LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const [rows] = await db.query(
      `SELECT u.id, u.username, u.email, u.full_name, u.role, u.is_active, u.created_at,
              u.department_id, d.name as department_name
       FROM users u
       LEFT JOIN departments d ON u.department_id = d.id
       WHERE ${whereClause}
       ORDER BY u.created_at DESC LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );

    // Load assigned departments for faculty officers
    const userIds = rows.filter(u => u.role === 'faculty_officer').map(u => u.id);
    let deptMap = {};
    if (userIds.length) {
      const [deptRows] = await db.query(
        `SELECT ud.user_id, d.id, d.name, d.code
         FROM user_departments ud
         JOIN departments d ON ud.department_id = d.id
         WHERE ud.user_id IN (?)`,
        [userIds]
      );
      deptRows.forEach(r => {
        if (!deptMap[r.user_id]) deptMap[r.user_id] = [];
        deptMap[r.user_id].push({ id: r.id, name: r.name, code: r.code });
      });
    }

    const usersWithDepts = rows.map(u => ({
      ...u,
      departments: deptMap[u.id] || []
    }));

    const [countRows] = await db.query(
      `SELECT COUNT(*) as total FROM users u WHERE ${whereClause}`,
      params
    );

    res.json({
      success: true,
      users: usersWithDepts,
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
 * POST /api/admin/users
 */
const createUser = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { username, email, full_name, role, password, department_ids } = req.body;

    const validRoles = ['admin', 'registrar', 'faculty_officer', 'cost_officer', 'revenue_officer', 'alumni_officer'];
    if (!validRoles.includes(role)) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Invalid role.' });
    }

    const [existing] = await conn.query(
      'SELECT id FROM users WHERE username = ?',
      [username]
    );
    if (existing.length) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Username already exists.' });
    }

    const hash = await bcrypt.hash(password || 'BDU@1234', 10);
    const [result] = await conn.query(
      'INSERT INTO users (username, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
      [username, email || null, hash, full_name, role]
    );

    // Save multiple departments for faculty_officer
    if (role === 'faculty_officer' && Array.isArray(department_ids) && department_ids.length) {
      for (const deptId of department_ids) {
        await conn.query(
          'INSERT IGNORE INTO user_departments (user_id, department_id) VALUES (?, ?)',
          [result.insertId, deptId]
        );
      }
    }

    await conn.commit();
    logActivity(req.user.id, 'CREATE_USER', 'users', result.insertId, `Created user ${username}`, req.ip);
    res.status(201).json({ success: true, message: 'User created successfully.', id: result.insertId });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error.' });
  } finally {
    conn.release();
  }
};

/**
 * PUT /api/admin/users/:id
 */
const updateUser = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { full_name, email, role, is_active, department_ids, username } = req.body;
    const userId = req.params.id;

    if (parseInt(userId) === req.user.id && is_active === false) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Cannot deactivate your own account.' });
    }

    // Check username uniqueness if changed
    if (username) {
      const [existing] = await conn.query(
        'SELECT id FROM users WHERE username = ? AND id != ?', [username, userId]
      );
      if (existing.length) {
        await conn.rollback();
        return res.status(400).json({ success: false, message: 'Username already taken.' });
      }
      await conn.query(
        'UPDATE users SET username=?, full_name=?, email=?, role=?, is_active=? WHERE id=?',
        [username, full_name, email || null, role, is_active !== undefined ? is_active : true, userId]
      );
    } else {
      await conn.query(
        'UPDATE users SET full_name=?, email=?, role=?, is_active=? WHERE id=?',
        [full_name, email || null, role, is_active !== undefined ? is_active : true, userId]
      );
    }

    // Update departments for faculty_officer
    if (role === 'faculty_officer') {
      await conn.query('DELETE FROM user_departments WHERE user_id = ?', [userId]);
      if (Array.isArray(department_ids) && department_ids.length) {
        for (const deptId of department_ids) {
          await conn.query(
            'INSERT IGNORE INTO user_departments (user_id, department_id) VALUES (?, ?)',
            [userId, deptId]
          );
        }
      }
    }

    await conn.commit();
    logActivity(req.user.id, 'UPDATE_USER', 'users', userId, `Updated user ${userId}`, req.ip);
    res.json({ success: true, message: 'User updated successfully.' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: 'Server error.' });
  } finally {
    conn.release();
  }
};

/**
 * PUT /api/admin/users/:id/reset-password
 */
const resetPassword = async (req, res) => {
  try {
    const { new_password } = req.body;
    const userId = req.params.id;

    // Get user info to determine role and username
    const [userRows] = await db.query('SELECT username, role FROM users WHERE id = ?', [userId]);
    if (!userRows.length) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const user = userRows[0];

    // Default password depends on role
    let defaultPassword;
    if (new_password) {
      defaultPassword = new_password;
    } else if (user.role === 'student') {
      defaultPassword = `BDU@${user.username.toUpperCase()}`;
    } else {
      defaultPassword = 'BDU@1234';
    }

    const hash = await bcrypt.hash(defaultPassword, 10);
    await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [hash, userId]);

    logActivity(req.user.id, 'RESET_PASSWORD', 'users', userId, `Password reset for user ${userId}`, req.ip);

    res.json({
      success: true,
      message: 'Password reset successfully.',
      temporary_password: new_password ? undefined : defaultPassword
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * GET /api/admin/logs
 */
const getActivityLogs = async (req, res) => {
  try {
    const { page = 1, limit = 50, user_id, action, date_from, date_to, search } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '1=1';
    const params = [];

    if (user_id) {
      whereClause += ' AND al.user_id = ?';
      params.push(user_id);
    }

    if (action) {
      whereClause += ' AND al.action LIKE ?';
      params.push(`%${action}%`);
    }

    if (search) {
      whereClause += ' AND (u.full_name LIKE ? OR u.username LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    if (date_from) {
      whereClause += ' AND DATE(al.created_at) >= ?';
      params.push(date_from);
    }

    if (date_to) {
      whereClause += ' AND DATE(al.created_at) <= ?';
      params.push(date_to);
    }

    const [rows] = await db.query(
      `SELECT al.*, u.username, u.full_name, u.role
       FROM activity_logs al
       LEFT JOIN users u ON al.user_id = u.id
       WHERE ${whereClause}
       ORDER BY al.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );

    const [countRows] = await db.query(
      `SELECT COUNT(*) as total FROM activity_logs al
       LEFT JOIN users u ON al.user_id = u.id
       WHERE ${whereClause}`,
      params
    );

    res.json({
      success: true,
      logs: rows.map(r => ({ ...r, description: r.details })),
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
 * DELETE /api/admin/users/:id
 */
const deleteUser = async (req, res) => {
  try {
    const userId = req.params.id;

    // Prevent deleting own account
    if (parseInt(userId) === req.user.id) {
      return res.status(400).json({ success: false, message: 'Cannot delete your own account.' });
    }

    const [rows] = await db.query('SELECT role FROM users WHERE id = ?', [userId]);
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    await db.query('DELETE FROM users WHERE id = ?', [userId]);

    logActivity(req.user.id, 'DELETE_USER', 'users', userId, `Deleted user ${userId}`, req.ip);

    res.json({ success: true, message: 'User deleted successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * GET /api/admin/password-reset-requests
 */
const getPasswordResetRequests = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT al.id, al.created_at, al.details, al.ip_address,
              u.id as user_id, u.username, u.full_name, u.role
       FROM activity_logs al
       JOIN users u ON al.user_id = u.id
       WHERE al.action = 'PASSWORD_RESET_REQUEST'
       ORDER BY al.created_at DESC
       LIMIT 50`
    );
    res.json({ success: true, requests: rows });
  } catch (err) {
    console.error('Get password reset requests error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * DELETE /api/admin/password-reset-requests/:id
 */
const deletePasswordResetRequest = async (req, res) => {
  try {
    await db.query(
      `DELETE FROM activity_logs WHERE id = ? AND action = 'PASSWORD_RESET_REQUEST'`,
      [req.params.id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * GET /api/admin/deactivated-students
 * Returns all students whose accounts were deactivated after grade report was issued.
 */
const getDeactivatedStudents = async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = "u.role = 'student' AND u.is_active = FALSE";
    const params = [];

    if (search) {
      whereClause += ' AND (s.full_name LIKE ? OR s.student_id LIKE ? OR d.name LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const [rows] = await db.query(
      `SELECT s.id, s.student_id, s.full_name, s.gender, s.faculty, s.enrollment_type,
              s.year_of_study, s.academic_year, s.phone, s.email, s.year_of_graduation,
              u.id as user_id, u.username, u.is_active,
              d.name as department_name, d.code as dept_code,
              ca.status as agreement_status,
              p.amount_paid, p.payment_date, p.receipt_number,
              grc.status as grade_report_status, grc.given_at,
              gu.full_name as given_by_name
       FROM students s
       JOIN users u ON s.user_id = u.id
       LEFT JOIN departments d ON s.department_id = d.id
       LEFT JOIN cost_agreements ca ON s.id = ca.student_id
       LEFT JOIN payments p ON s.id = p.student_id
       LEFT JOIN grade_report_clearances grc ON s.id = grc.student_id
       LEFT JOIN users gu ON grc.given_by = gu.id
       WHERE ${whereClause}
       ORDER BY grc.given_at DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );

    const [countRows] = await db.query(
      `SELECT COUNT(*) as total
       FROM students s
       JOIN users u ON s.user_id = u.id
       LEFT JOIN departments d ON s.department_id = d.id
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
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * PUT /api/admin/deactivated-students/:studentId/reactivate
 * Allows admin to re-enable a student account (e.g. in case of dispute).
 */
const reactivateStudent = async (req, res) => {
  try {
    const { studentId } = req.params;

    const [studentRows] = await db.query(
      'SELECT user_id, student_id FROM students WHERE id = ?',
      [studentId]
    );

    if (!studentRows.length) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    await db.query('UPDATE users SET is_active = TRUE WHERE id = ?', [studentRows[0].user_id]);

    logActivity(req.user.id, 'STUDENT_ACCOUNT_REACTIVATED', 'users', studentRows[0].user_id,
      `Student account reactivated for student ${studentRows[0].student_id} by admin`, req.ip);

    res.json({ success: true, message: 'Student account reactivated successfully.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { 
  getAllUsers, createUser, updateUser, resetPassword, 
  getActivityLogs, deleteUser, getPasswordResetRequests, deletePasswordResetRequest,
  getDeactivatedStudents, reactivateStudent
};

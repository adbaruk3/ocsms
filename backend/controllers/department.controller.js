const db = require('../config/db');
const { logActivity } = require('../middleware/logger.middleware');

/** GET /api/departments */
const getAllDepartments = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM departments ORDER BY name');
    res.json({ success: true, departments: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/** GET /api/departments/assigned */
const getAssignedDepartments = async (req, res) => {
  try {
    if (req.user.role !== 'faculty_officer') {
      return res.json({ success: true, departments: [] });
    }

    const [rows] = await db.query(
      `SELECT d.id, d.name, d.code
       FROM user_departments ud
       JOIN departments d ON ud.department_id = d.id
       WHERE ud.user_id = ?
       ORDER BY d.name`,
      [req.user.id]
    );

    res.json({ success: true, departments: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/** POST /api/departments */
const createDepartment = async (req, res) => {
  try {
    const { name, code } = req.body;
    if (!name || !code) {
      return res.status(400).json({ success: false, message: 'Name and code are required.' });
    }

    const [existing] = await db.query(
      'SELECT id FROM departments WHERE code = ? OR name = ?',
      [code.trim().toUpperCase(), name.trim()]
    );
    if (existing.length) {
      return res.status(400).json({ success: false, message: 'Department name or code already exists.' });
    }

    const [result] = await db.query(
      'INSERT INTO departments (name, code) VALUES (?, ?)',
      [name.trim(), code.trim().toUpperCase()]
    );

    logActivity(req.user.id, 'CREATE_DEPARTMENT', 'departments', result.insertId,
      `Created department: ${name}`, req.ip);

    res.status(201).json({ success: true, message: 'Department created.', id: result.insertId });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/** PUT /api/departments/:id */
const updateDepartment = async (req, res) => {
  try {
    const { name, code } = req.body;
    const { id } = req.params;

    if (!name || !code) {
      return res.status(400).json({ success: false, message: 'Name and code are required.' });
    }

    const [existing] = await db.query(
      'SELECT id FROM departments WHERE (code = ? OR name = ?) AND id != ?',
      [code.trim().toUpperCase(), name.trim(), id]
    );
    if (existing.length) {
      return res.status(400).json({ success: false, message: 'Department name or code already exists.' });
    }

    await db.query(
      'UPDATE departments SET name = ?, code = ? WHERE id = ?',
      [name.trim(), code.trim().toUpperCase(), id]
    );

    logActivity(req.user.id, 'UPDATE_DEPARTMENT', 'departments', id,
      `Updated department: ${name}`, req.ip);

    res.json({ success: true, message: 'Department updated.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/** DELETE /api/departments/:id */
const deleteDepartment = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if any students are using this department
    const [students] = await db.query(
      'SELECT COUNT(*) as count FROM students WHERE department_id = ?', [id]
    );
    if (students[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete — ${students[0].count} student(s) are assigned to this department.`
      });
    }

    await db.query('DELETE FROM departments WHERE id = ?', [id]);

    logActivity(req.user.id, 'DELETE_DEPARTMENT', 'departments', id,
      `Deleted department ${id}`, req.ip);

    res.json({ success: true, message: 'Department deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { getAllDepartments, getAssignedDepartments, createDepartment, updateDepartment, deleteDepartment };

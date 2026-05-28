/**
 * Cost Controller
 * ================
 * Handles cost assignment and cost structure management
 * 
 * Cost Workflow:
 * 1. Faculty creates cost structures at department level (once per year)
 * 2. Cost officer assigns costs to approved agreements
 * 3. Costs include: education, food, dormitory, exit exam fees
 * 4. Agreement status changes from VERIFIED -> APPROVED (costs assigned)
 */

const db = require('../config/db');
const { logActivity } = require('../middleware/logger.middleware');

/**
 * assignCost() - Assign costs to a verified agreement
 * 
 * POST /api/costs/assign
 * Requires: cost_officer role
 * 
 * Process:
 * 1. Validate agreement exists and has status VERIFIED
 * 2. Calculate total cost from all fee components
 * 3. Update agreement with cost breakdown and mark as APPROVED
 * 4. Log the assignment for audit trail
 * 
 * Fee Components:
 * - education_fee: Tuition/education costs
 * - food_fee: Campus food/meal costs
 * - dormitory_fee: Housing/dormitory costs
 * - exit_exam_fee: Final exam or exit costs (default 500)
 * - total_cost: Sum of all fees
 * 
 * Only VERIFIED agreements can receive cost assignments
 */
const assignCost = async (req, res) => {
  try {
    const { agreement_id, education_fee, food_fee, dormitory_fee, exit_exam_fee } = req.body;

    if (!agreement_id) {
      return res.status(400).json({ success: false, message: 'agreement_id is required.' });
    }

    // Fetch agreement from database
    const [agreementRows] = await db.query(
      'SELECT * FROM cost_agreements WHERE id = ?',
      [agreement_id]
    );

    if (!agreementRows.length) {
      return res.status(404).json({ success: false, message: 'Agreement not found.' });
    }

    // Check if agreement is in VERIFIED status
    // Only VERIFIED agreements (faculty approved) can have costs assigned
    if (agreementRows[0].status !== 'VERIFIED') {
      return res.status(400).json({
        success: false,
        message: `Agreement must be VERIFIED before assigning cost. Current: ${agreementRows[0].status}`
      });
    }

    // Parse and calculate all fee components
    // Use 0 as default for missing fees; exit_exam_fee defaults to 500 if not provided
    const edFee = parseFloat(education_fee) || 0;
    const foodFee = parseFloat(food_fee) || 0;
    const dormFee = parseFloat(dormitory_fee) || 0;
    const exitFee = parseFloat(exit_exam_fee) || 500;
    
    // Calculate total cost by summing all components
    const total = edFee + foodFee + dormFee + exitFee;

    // Update agreement with cost breakdown and mark as APPROVED
    await db.query(
      `UPDATE cost_agreements
       SET education_fee=?, food_fee=?, dormitory_fee=?, exit_exam_fee=?,
           total_cost=?, status='APPROVED'
       WHERE id=?`,
      [edFee, foodFee, dormFee, exitFee, total, agreement_id]
    );

    logActivity(req.user.id, 'ASSIGN_COST', 'cost_agreements', agreement_id,
      `Cost assigned to agreement ${agreement_id}`, req.ip);

    res.json({ success: true, message: 'Cost assigned successfully.' });
  } catch (err) {
    console.error('Assign cost error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * getAllCosts() - Get all cost structures
 * 
 * GET /api/costs
 * Query params: search, page, limit
 * 
 * Returns department-level cost structures (not individual student costs)
 * Supports pagination and search by department name or academic year
 */
const getAllCosts = async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '1=1';
    const params = [];

    // Search by department name or academic year
    if (search) {
      whereClause += ' AND (d.name LIKE ? OR cs.academic_year LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    // Query cost structures with department and creator information
    const [rows] = await db.query(
      `SELECT cs.*, d.name as department_name, d.code as dept_code,
              u.full_name as created_by_name
       FROM cost_structures cs
       JOIN departments d ON cs.department_id = d.id
       JOIN users u ON cs.created_by = u.id
       WHERE ${whereClause}
       ORDER BY cs.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );

    const [countRows] = await db.query(
      `SELECT COUNT(*) as total FROM cost_structures cs
       JOIN departments d ON cs.department_id = d.id
       WHERE ${whereClause}`,
      params
    );

    res.json({
      success: true,
      costs: rows,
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
 * POST /api/costs/structure - Create/update department cost structure
 */
const createCostStructure = async (req, res) => {
  try {
    const { department_id, academic_year, education_fee, food_fee, dormitory_fee, exit_exam_fee } = req.body;

    if (!department_id || !academic_year) {
      return res.status(400).json({ success: false, message: 'department_id and academic_year are required.' });
    }

    const edFee = parseFloat(education_fee);
    const foodFee = parseFloat(food_fee);
    const dormFee = parseFloat(dormitory_fee);
    const exitFee = parseFloat(exit_exam_fee);

    if ([edFee, foodFee, dormFee, exitFee].some(v => Number.isNaN(v) || v < 0)) {
      return res.status(400).json({ success: false, message: 'All cost fields must be non-negative numbers.' });
    }

    // Validate department exists
    const [deptRows] = await db.query('SELECT id FROM departments WHERE id = ?', [department_id]);
    if (!deptRows.length) {
      return res.status(404).json({ success: false, message: 'Department not found.' });
    }

    // Upsert
    const [existing] = await db.query(
      'SELECT id FROM cost_structures WHERE department_id = ? AND academic_year = ?',
      [department_id, academic_year]
    );

    if (existing.length) {
      await db.query(
        `UPDATE cost_structures SET education_fee=?, food_fee=?, dormitory_fee=?, exit_exam_fee=?, created_by=?
         WHERE department_id=? AND academic_year=?`,
        [edFee, foodFee, dormFee, exitFee, req.user.id, department_id, academic_year]
      );
      logActivity(req.user.id, 'UPDATE_COST_STRUCTURE', 'cost_structures', existing[0].id,
        `Updated cost structure for dept ${department_id}`, req.ip);
      return res.json({ success: true, message: 'Cost structure updated.' });
    }

    const [result] = await db.query(
      `INSERT INTO cost_structures (department_id, academic_year, education_fee, food_fee, dormitory_fee, exit_exam_fee, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [department_id, academic_year, edFee, foodFee, dormFee, exitFee, req.user.id]
    );

    logActivity(req.user.id, 'CREATE_COST_STRUCTURE', 'cost_structures', result.insertId,
      `Created cost structure for dept ${department_id}`, req.ip);

    res.status(201).json({ success: true, message: 'Cost structure created.', id: result.insertId });
  } catch (err) {
    console.error('Create cost structure error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * GET /api/costs/verified-agreements - VERIFIED agreements awaiting cost assignment
 */
const getVerifiedAgreements = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT ca.*, s.full_name, s.student_id as student_number,
              s.year_of_study, s.enrollment_type,
              d.name as department, d.id as dept_id,
              cs.education_fee as dept_edu_fee, cs.food_fee as dept_food_fee,
              cs.dormitory_fee as dept_dorm_fee, cs.exit_exam_fee as dept_exit_fee,
              cs.total_fee as dept_total_fee, cs.academic_year as dept_academic_year
       FROM cost_agreements ca
       JOIN students s ON ca.student_id = s.id
       LEFT JOIN departments d ON s.department_id = d.id
       LEFT JOIN cost_structures cs ON (cs.department_id = s.department_id AND cs.academic_year = s.academic_year)
       WHERE ca.status = 'VERIFIED'
       ORDER BY ca.verified_at DESC`
    );

    res.json({ success: true, agreements: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * GET /api/costs/departments - Get all departments
 */
const getDepartments = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM departments ORDER BY name');
    res.json({ success: true, departments: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * GET /api/costs/assigned - Get all agreements with assigned costs (APPROVED status)
 */
const getAssignedCosts = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT ca.id, ca.education_fee, ca.food_fee, ca.dormitory_fee, 
              ca.exit_exam_fee, ca.total_cost, ca.created_at,
              s.full_name, s.student_id as student_number,
              s.year_of_study, s.enrollment_type,
              d.name as department, d.id as dept_id,
              p.id as payment_id
       FROM cost_agreements ca
       JOIN students s ON ca.student_id = s.id
       LEFT JOIN departments d ON s.department_id = d.id
       LEFT JOIN payments p ON p.student_id = s.id
       WHERE ca.status = 'APPROVED'
       ORDER BY ca.updated_at DESC`
    );

    res.json({ success: true, costs: rows });
  } catch (err) {
    console.error('Get assigned costs error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * PUT /api/costs/:id - Update assigned cost on an APPROVED agreement
 */
const updateCost = async (req, res) => {
  try {
    const { education_fee, food_fee, dormitory_fee, exit_exam_fee } = req.body;
    const agreementId = req.params.id;

    const [rows] = await db.query('SELECT id, status FROM cost_agreements WHERE id = ?', [agreementId]);
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Agreement not found.' });
    }
    if (rows[0].status !== 'APPROVED') {
      return res.status(400).json({ success: false, message: 'Only APPROVED agreements can be edited.' });
    }

    const edFee  = parseFloat(education_fee)  || 0;
    const foodFee = parseFloat(food_fee)       || 0;
    const dormFee = parseFloat(dormitory_fee)  || 0;
    const exitFee = parseFloat(exit_exam_fee)  || 500;
    const total   = edFee + foodFee + dormFee + exitFee;

    await db.query(
      `UPDATE cost_agreements
       SET education_fee=?, food_fee=?, dormitory_fee=?, exit_exam_fee=?, total_cost=?
       WHERE id=?`,
      [edFee, foodFee, dormFee, exitFee, total, agreementId]
    );

    logActivity(req.user.id, 'UPDATE_COST', 'cost_agreements', agreementId,
      `Cost updated for agreement ${agreementId}`, req.ip);

    res.json({ success: true, message: 'Cost updated successfully.' });
  } catch (err) {
    console.error('Update cost error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { assignCost, updateCost, getAllCosts, createCostStructure, getVerifiedAgreements, getDepartments, getAssignedCosts };

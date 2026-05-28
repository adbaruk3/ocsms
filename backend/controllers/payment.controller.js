/**
 * Payment Controller
 * ===================
 * Handles payment recording and management
 * 
 * IMPORTANT: Only FULL payments are allowed
 * - Students must pay the complete total_cost amount
 * - Partial payments are rejected
 * - Each agreement can only have one payment record
 * 
 * Uses database transactions to ensure data consistency
 */

const db = require('../config/db');
const { logActivity } = require('../middleware/logger.middleware');

/**
 * recordPayment() - Record full payment for an approved agreement
 * 
 * POST /api/payments
 * Requires: revenue_officer role
 * 
 * CRITICAL BUSINESS RULE:
 * - Student MUST pay the FULL amount (total_cost)
 * - Partial payments are REJECTED
 * - Prevents students from paying less than required
 * 
 * Process:
 * 1. Validate agreement exists and is APPROVED
 * 2. Validate payment amount equals total_cost (FULL PAYMENT ONLY)
 * 3. Check receipt_number uniqueness (no duplicate receipts)
 * 4. Check agreement hasn't been paid already
 * 5. Insert payment record and grade report clearance record
 * 6. Commit transaction (all or nothing)
 * 
 * Uses transaction: If ANY validation fails, entire transaction rolls back
 */
const recordPayment = async (req, res) => {
  const conn = await db.getConnection(); // Get connection for transaction
  try {
    await conn.beginTransaction(); // Start database transaction

    const { agreement_id, bank_reference, payment_date, amount_paid } = req.body;

    // Validate required fields
    if (!agreement_id) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'agreement_id is required.' });
    }

    // Auto-generate receipt number if not provided
    const receipt_number = req.body.receipt_number || `RCP-${Date.now()}`;

    // Fetch the agreement to validate and get student info
    const [agreementRows] = await conn.query(
      'SELECT * FROM cost_agreements WHERE id = ?',
      [agreement_id]
    );
    if (!agreementRows.length) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Agreement not found.' });
    }

    const agreement = agreementRows[0];

    // CRITICAL: Agreement must be APPROVED before payment
    // Workflow: SUBMITTED -> VERIFIED -> APPROVED -> PAID
    if (agreement.status !== 'APPROVED') {
      await conn.rollback();
      return res.status(400).json({ success: false, message: `Agreement must be APPROVED before payment. Current: ${agreement.status}` });
    }

    // Validate total_cost is valid
    if (parseFloat(agreement.total_cost) <= 0) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Agreement total cost is invalid. Cannot record payment.' });
    }

    // CRITICAL VALIDATION: Amount paid must equal total cost (FULL PAYMENT ONLY)
    const amountPaid = amount_paid !== undefined ? parseFloat(amount_paid) : parseFloat(agreement.total_cost);
    if (Number.isNaN(amountPaid) || amountPaid <= 0) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Amount paid must be a valid positive number.' });
    }

    // THIS IS THE KEY BUSINESS RULE: Reject if payment doesn't equal total cost
    // Prevents partial payments and ensures full cost sharing participation
    if (amountPaid !== parseFloat(agreement.total_cost)) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Full payment is required. Amount must equal the total cost.' });
    }

    // Prevent duplicate payments: Check if agreement already has a payment
    const [existingPayment] = await conn.query(
      'SELECT id FROM payments WHERE agreement_id = ?',
      [agreement_id]
    );
    if (existingPayment.length) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Payment already recorded for this agreement.' });
    }

    // Prevent duplicate receipt numbers: Each receipt must be unique
    // Multiple students cannot submit same receipt
    const [existingReceipt] = await conn.query(
      'SELECT id FROM payments WHERE receipt_number = ?',
      [receipt_number]
    );
    if (existingReceipt.length) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Receipt number already exists.' });
    }

    // Use provided payment date or today's date
    const pDate = payment_date || new Date().toISOString().split('T')[0];

    // Insert payment record into database
    const [result] = await conn.query(
      `INSERT INTO payments (student_id, agreement_id, amount_paid, payment_date, receipt_number, bank_reference, recorded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [agreement.student_id, agreement_id, amountPaid, pDate,
       receipt_number, bank_reference || null, req.user.id]
    );

    // Create grade report clearance record
    // This marks the student as eligible to receive their grade report
    await conn.query(
      'INSERT INTO grade_report_clearances (student_id, payment_id) VALUES (?, ?)',
      [agreement.student_id, result.insertId]
    );

    // Commit transaction: Save all changes to database
    await conn.commit();

    logActivity(req.user.id, 'RECORD_PAYMENT', 'payments', result.insertId,
      `Payment recorded for student ${agreement.student_id}, receipt: ${receipt_number}`, req.ip);

    res.status(201).json({
      success: true,
      message: 'Payment recorded successfully.',
      payment_id: result.insertId,
      amount_paid: agreement.total_cost
    });
  } catch (err) {
    // If any error occurs, rollback entire transaction
    await conn.rollback();
    console.error('Record payment error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  } finally {
    // Always release connection back to pool
    conn.release();
  }
};

/**
 * getAllPayments() - Get list of all payments
 * 
 * GET /api/payments
 * Query params: search, page, limit
 * Supports pagination and search by student name or receipt number
 */
const getAllPayments = async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '1=1';
    const params = [];

    // Search across student name, student ID, and receipt number
    if (search) {
      whereClause += ' AND (s.full_name LIKE ? OR s.student_id LIKE ? OR p.receipt_number LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const [rows] = await db.query(
      `SELECT p.*, s.full_name, s.student_id as student_number,
              d.name as department,
              ca.education_fee, ca.food_fee, ca.dormitory_fee, ca.exit_exam_fee, ca.total_cost,
              u.full_name as recorded_by_name
       FROM payments p
       JOIN students s ON p.student_id = s.id
       LEFT JOIN departments d ON s.department_id = d.id
       JOIN cost_agreements ca ON p.agreement_id = ca.id
       JOIN users u ON p.recorded_by = u.id
       WHERE ${whereClause}
       ORDER BY p.payment_date DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );

    const [countRows] = await db.query(
      `SELECT COUNT(*) as total FROM payments p
       JOIN students s ON p.student_id = s.id
       WHERE ${whereClause}`,
      params
    );

    res.json({
      success: true,
      payments: rows,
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
 * GET /api/payments/unpaid - APPROVED agreements not yet paid
 */
const getUnpaidStudents = async (req, res) => {
  try {
    const { search } = req.query;
    let whereClause = "ca.status = 'APPROVED'";
    const params = [];

    if (search) {
      whereClause += ' AND (s.full_name LIKE ? OR s.student_id LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    const [rows] = await db.query(
      `SELECT ca.*, s.full_name, s.student_id as student_number,
              d.name as department, s.id as student_db_id
       FROM cost_agreements ca
       JOIN students s ON ca.student_id = s.id
       LEFT JOIN departments d ON s.department_id = d.id
       LEFT JOIN payments p ON ca.student_id = p.student_id
       WHERE ${whereClause} AND p.id IS NULL
       ORDER BY ca.updated_at DESC`,
      params
    );

    res.json({ success: true, students: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * GET /api/payments/student/:studentId
 */
const getPaymentByStudent = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT p.*, s.full_name, s.student_id as student_number,
              d.name as department,
              ca.education_fee, ca.food_fee, ca.dormitory_fee, ca.exit_exam_fee, ca.total_cost,
              u.full_name as recorded_by_name
       FROM payments p
       JOIN students s ON p.student_id = s.id
       LEFT JOIN departments d ON s.department_id = d.id
       JOIN cost_agreements ca ON p.agreement_id = ca.id
       JOIN users u ON p.recorded_by = u.id
       WHERE p.student_id = ?`,
      [req.params.studentId]
    );

    if (!rows.length) {
      return res.json({ success: true, payment: null });
    }

    res.json({ success: true, payment: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { recordPayment, getAllPayments, getUnpaidStudents, getPaymentByStudent };

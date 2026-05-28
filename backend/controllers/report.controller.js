const db = require('../config/db');

/**
 * GET /api/reports/summary
 */
const getSummary = async (req, res) => {
  try {
    const { academic_year } = req.query;
    let yearFilter = '';
    const params = [];
    if (academic_year) {
      yearFilter = 'AND s.year_of_graduation = ?';
      params.push(academic_year);
    }

    const [[studentCount]] = await db.query(
      `SELECT COUNT(*) as total FROM students s JOIN users u ON s.user_id = u.id WHERE u.is_active = TRUE ${yearFilter}`,
      params
    );
    const [[allStudentCount]] = await db.query(
      `SELECT COUNT(*) as total FROM students s ${yearFilter ? 'WHERE 1=1 ' + yearFilter : ''}`,
      params
    );
    const [[deactivatedCount]] = await db.query(
      `SELECT COUNT(*) as total FROM students s JOIN users u ON s.user_id = u.id WHERE u.is_active = FALSE ${yearFilter}`,
      params
    );
    const [[agreementStats]] = await db.query(
      `SELECT
        COUNT(*) as total,
        SUM(CASE WHEN ca.status = 'PENDING' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN ca.status IN ('VERIFIED', 'APPROVED') THEN 1 ELSE 0 END) as verified,
        SUM(CASE WHEN ca.status = 'REJECTED' THEN 1 ELSE 0 END) as rejected,
        SUM(CASE WHEN ca.status = 'APPROVED' THEN 1 ELSE 0 END) as cost_assigned
       FROM cost_agreements ca
       JOIN students s ON ca.student_id = s.id
       WHERE 1=1 ${yearFilter}`,
      params
    );
    const [[paymentStats]] = await db.query(
      `SELECT COUNT(*) as paid_count, COALESCE(SUM(p.amount_paid), 0) as total_collected
       FROM payments p
       JOIN students s ON p.student_id = s.id
       WHERE 1=1 ${yearFilter}`,
      params
    );
    const [[costStats]] = await db.query(
      `SELECT COALESCE(SUM(ca.total_cost), 0) as total_expected
       FROM cost_agreements ca
       JOIN students s ON ca.student_id = s.id
       WHERE ca.status = 'APPROVED' ${yearFilter}`,
      params
    );
    const [[gradeStats]] = await db.query(
      `SELECT COUNT(*) as total_clearances,
        SUM(CASE WHEN grc.status = 'GIVEN' THEN 1 ELSE 0 END) as given
       FROM grade_report_clearances grc
       JOIN students s ON grc.student_id = s.id
       WHERE 1=1 ${yearFilter}`,
      params
    );

    // Graduation years for filter dropdown
    const [academicYears] = await db.query(
      'SELECT DISTINCT year_of_graduation as academic_year FROM students WHERE year_of_graduation IS NOT NULL ORDER BY year_of_graduation DESC'
    );

    const unpaidCount = (allStudentCount.total || 0) - (paymentStats.paid_count || 0);

    res.json({
      success: true,
      academic_years: academicYears.map(r => r.academic_year),
      summary: {
        total_students: allStudentCount.total,
        active_students: studentCount.total,
        deactivated_students: deactivatedCount.total,
        agreements: {
          total: agreementStats.total,
          pending: agreementStats.pending,
          verified: agreementStats.verified,
          rejected: agreementStats.rejected,
          cost_assigned: agreementStats.cost_assigned
        },
        payments: {
          paid_count: paymentStats.paid_count,
          unpaid_count: unpaidCount < 0 ? 0 : unpaidCount,
          total_collected: parseFloat(paymentStats.total_collected),
          total_expected: parseFloat(costStats.total_expected),
          outstanding: parseFloat(costStats.total_expected) - parseFloat(paymentStats.total_collected),
          collection_rate: costStats.total_expected > 0
            ? ((paymentStats.total_collected / costStats.total_expected) * 100).toFixed(2)
            : 0
        },
        grade_reports: {
          total: gradeStats.total_clearances,
          given: gradeStats.given,
          pending: gradeStats.total_clearances - gradeStats.given
        }
      }
    });
  } catch (err) {
    console.error('Report error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * GET /api/reports/financial
 */
const getFinancialReport = async (req, res) => {
  try {
    const { academic_year } = req.query;
    let yearFilter = '';
    const params = [];
    if (academic_year) {
      yearFilter = 'AND s.year_of_graduation = ?';
      params.push(academic_year);
    }

    const [byDepartment] = await db.query(
      `SELECT d.name as department, d.id as department_id,
        COUNT(DISTINCT ca.student_id) as students_with_cost,
        COALESCE(SUM(ca.total_cost), 0) as expected_revenue,
        COUNT(DISTINCT p.student_id) as paid_students,
        COALESCE(SUM(p.amount_paid), 0) as collected_revenue
       FROM cost_agreements ca
       JOIN students s ON ca.student_id = s.id
       JOIN departments d ON s.department_id = d.id
       LEFT JOIN payments p ON ca.student_id = p.student_id
       WHERE ca.status = 'APPROVED' ${yearFilter}
       GROUP BY d.id, d.name
       ORDER BY expected_revenue DESC`,
      params
    );

    const [[totals]] = await db.query(
      `SELECT
        COUNT(DISTINCT ca.student_id) as total_with_cost,
        COALESCE(SUM(ca.total_cost), 0) as total_expected,
        COUNT(DISTINCT p.student_id) as total_paid,
        COALESCE(SUM(p.amount_paid), 0) as total_collected
       FROM cost_agreements ca
       JOIN students s ON ca.student_id = s.id
       LEFT JOIN payments p ON ca.student_id = p.student_id
       WHERE ca.status = 'APPROVED' ${yearFilter}`,
      params
    );

    res.json({
      success: true,
      report: {
        by_department: byDepartment,
        totals: {
          total_with_cost: totals.total_with_cost,
          total_expected: parseFloat(totals.total_expected),
          total_paid: totals.total_paid,
          total_unpaid: totals.total_with_cost - totals.total_paid,
          total_collected: parseFloat(totals.total_collected),
          outstanding: parseFloat(totals.total_expected) - parseFloat(totals.total_collected)
        }
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * GET /api/reports/unpaid/:departmentId - Unpaid students for a department
 */
const getUnpaidByDepartment = async (req, res) => {
  try {
    const { departmentId } = req.params;
    const { academic_year } = req.query;
    let yearFilter = '';
    const params = [departmentId];
    if (academic_year) {
      yearFilter = 'AND s.year_of_graduation = ?';
      params.push(academic_year);
    }

    const [rows] = await db.query(
      `SELECT s.full_name, s.student_id, s.year_of_study, s.academic_year,
              ca.total_cost, ca.status as agreement_status
       FROM cost_agreements ca
       JOIN students s ON ca.student_id = s.id
       LEFT JOIN payments p ON ca.student_id = p.student_id
       WHERE ca.status = 'APPROVED'
         AND s.department_id = ?
         AND p.id IS NULL
         ${yearFilter}
       ORDER BY s.full_name`,
      params
    );

    res.json({ success: true, students: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { getSummary, getFinancialReport, getUnpaidByDepartment };

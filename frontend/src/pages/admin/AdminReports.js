import React, { useEffect, useState, useCallback, useRef } from 'react';
import Layout from '../../components/Layout/Layout';
import { reportAPI } from '../../services/api';
import { toast } from 'react-toastify';
import * as XLSX from 'xlsx';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

export default function AdminReports() {
  const { t } = useTranslation();
  const [summary, setSummary] = useState(null);
  const [financial, setFinancial] = useState(null);
  const [loading, setLoading] = useState(true);
  const [academicYears, setAcademicYears] = useState([]);
  const [selectedYear, setSelectedYear] = useState('');
  const [unpaidModal, setUnpaidModal] = useState({ show: false, dept: null, students: [], loading: false });
  const location = useLocation();
  const activeFilter = new URLSearchParams(location.search).get('filter');
  const pipelineRef = useRef(null);

  const fetchData = useCallback(() => {
    setLoading(true);
    const params = selectedYear ? { academic_year: selectedYear } : {};
    Promise.all([
      reportAPI.getSummary(params),
      reportAPI.getFinancial(params),
    ]).then(([s, f]) => {
      setSummary(s.data.summary);
      setFinancial(f.data.report);
      if (s.data.academic_years?.length) setAcademicYears(s.data.academic_years);
    }).catch(() => toast.error(t('common.failedToLoad')))
      .finally(() => setLoading(false));
  }, [selectedYear, t]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (activeFilter && pipelineRef.current && !loading) {
      pipelineRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [activeFilter, loading]);

  const openUnpaid = async (dept) => {
    setUnpaidModal({ show: true, dept, students: [], loading: true });
    try {
      const params = selectedYear ? { academic_year: selectedYear } : {};
      const res = await reportAPI.getUnpaidByDepartment(dept.department_id, params);
      setUnpaidModal(prev => ({ ...prev, students: res.data.students, loading: false }));
    } catch {
      setUnpaidModal(prev => ({ ...prev, loading: false }));
      toast.error(t('common.failedToLoad'));
    }
  };

  const exportExcel = () => {
    if (!financial || !summary) return;

    const wb = XLSX.utils.book_new();

    const summaryData = [
      ['OCSMS Financial Report', 'All Years'],
      ['', ''],
      ['STUDENTS', ''],
      [t('admin.totalStudents'),       Number(summary.total_students)],
      [t('admin.activeStudents'),      Number(summary.active_students)],
      [t('admin.deactivatedStudents'), Number(summary.deactivated_students)],
      [t('admin.pipeline.paid'),       Number(summary.payments.paid_count)],
      [t('admin.unpaidStudents'),      Number(summary.payments.unpaid_count)],
      ['', ''],
      ['FINANCIALS', ''],
      [t('admin.totalExpected')  + ' (ETB)', Number(summary.payments.total_expected)],
      [t('admin.totalCollected') + ' (ETB)', Number(summary.payments.total_collected)],
      [t('common.outstanding')   + ' (ETB)', Number(summary.payments.outstanding)],
      [t('common.collectionRate') + ' (%)',  parseFloat(summary.payments.collection_rate)],
      ['', ''],
      [t('admin.agreementPipeline'), ''],
      [t('admin.pipeline.pending'),    Number(summary.agreements.pending)],
      [t('admin.pipeline.verified'),   Number(summary.agreements.verified)],
      [t('admin.pipeline.approved'),   Number(summary.agreements.cost_assigned)],
      [t('admin.pipeline.paid'),       Number(summary.payments.paid_count)],
      [t('admin.pipeline.gradeGiven'), Number(summary.grade_reports.given)],
    ];
    const ws1 = XLSX.utils.aoa_to_sheet(summaryData);
    ws1['!cols'] = [{ wch: 30 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(wb, ws1, 'Summary');

    const deptHeaders = [
      t('common.department'), t('common.students'),
      t('common.expected') + ' (ETB)', t('common.paid'), t('common.unpaid'),
      t('common.collected') + ' (ETB)', t('common.outstanding') + ' (ETB)', 'Rate (%)'
    ];
    const deptRows = financial.by_department.map(d => [
      d.department,
      d.students_with_cost,
      parseFloat(d.expected_revenue),
      d.paid_students,
      d.students_with_cost - d.paid_students,
      parseFloat(d.collected_revenue),
      parseFloat(d.expected_revenue) - parseFloat(d.collected_revenue),
      d.expected_revenue > 0 ? parseFloat(((d.collected_revenue / d.expected_revenue) * 100).toFixed(1)) : 0
    ]);
    deptRows.push([
      'TOTAL',
      financial.totals.total_with_cost,
      financial.totals.total_expected,
      financial.totals.total_paid,
      financial.totals.total_unpaid,
      financial.totals.total_collected,
      financial.totals.outstanding,
      financial.totals.total_expected > 0
        ? parseFloat(((financial.totals.total_collected / financial.totals.total_expected) * 100).toFixed(1))
        : 0
    ]);
    const ws2 = XLSX.utils.aoa_to_sheet([deptHeaders, ...deptRows]);
    ws2['!cols'] = [{ wch: 30 }, { wch: 10 }, { wch: 18 }, { wch: 8 }, { wch: 8 }, { wch: 18 }, { wch: 18 }, { wch: 10 }];
    XLSX.utils.book_append_sheet(wb, ws2, 'Revenue by Department');

    const fileName = `OCSMS_Report${selectedYear ? '_' + selectedYear : ''}.xlsx`;
    XLSX.writeFile(wb, fileName);
    toast.success(`${t('common.exportExcel')}: ${fileName}`);
  };

  if (loading) return (
    <Layout title={t('admin.adminReports')}>
      <div className="text-center py-5"><div className="spinner-border text-primary"></div></div>
    </Layout>
  );

  return (
    <Layout title={t('admin.adminReports')}>

      {/* Page Header */}
      <div className="d-flex align-items-center justify-content-between mb-4">
        <div>
          <h5 className="fw-bold mb-0" style={{ color: '#1e293b' }}>{t('admin.adminReports')}</h5>
          <small className="text-muted">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</small>
        </div>
        <button className="btn btn-success btn-sm px-3" onClick={exportExcel}>
          <i className="bi bi-file-earmark-excel me-2"></i>{t('common.exportExcel')}
        </button>
      </div>

      {summary && (<>

        {/* Gradient KPI Cards */}
        <div className="row g-3 mb-4">
          {[
            { label: t('admin.totalStudents'),       value: summary.total_students,        icon: 'bi-people-fill',             grad: 'linear-gradient(135deg,#6366f1,#8b5cf6)' },
            { label: t('admin.activeStudents'),      value: summary.active_students,       icon: 'bi-person-check-fill',       grad: 'linear-gradient(135deg,#10b981,#059669)' },
            { label: t('admin.totalCollected'),      value: `${Number(summary.payments.total_collected).toLocaleString()} ETB`, icon: 'bi-cash-coin', grad: 'linear-gradient(135deg,#f59e0b,#ef4444)' },
            { label: t('admin.unpaidStudents'),      value: summary.payments.unpaid_count, icon: 'bi-exclamation-circle-fill', grad: 'linear-gradient(135deg,#1e293b,#334155)' },
          ].map(c => (
            <div className="col-md-3" key={c.label}>
              <div className="p-3 rounded-3 text-white d-flex align-items-center justify-content-between" style={{ background: c.grad, minHeight: 90 }}>
                <div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, lineHeight: 1 }}>{c.value}</div>
                  <div style={{ fontSize: '0.75rem', opacity: 0.85, marginTop: 4 }}>{c.label}</div>
                  <div style={{ width: 60, height: 3, background: 'rgba(255,255,255,0.4)', borderRadius: 99, marginTop: 8 }}></div>
                </div>
                <i className={`bi ${c.icon}`} style={{ fontSize: '2rem', opacity: 0.35 }}></i>
              </div>
            </div>
          ))}
        </div>

        {/* Charts Row — Donut left, Collection Rate right */}
        <div className="row g-3 mb-4">

          {/* Donut Chart — Student breakdown */}
          <div className="col-lg-6">
            <div className="p-4 rounded-3 h-100 d-flex flex-column" style={{ background: '#fff', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
              <div className="fw-bold mb-1" style={{ color: '#1e293b' }}>{t('admin.totalStudents')}</div>
              <small className="text-muted mb-3">{t('admin.activeStudents')} vs {t('admin.deactivatedStudents')}</small>
              <div style={{ flex: 1, position: 'relative' }}>
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={[
                      { name: t('admin.activeStudents'),      value: summary.active_students },
                      { name: t('admin.deactivatedStudents'), value: summary.deactivated_students },
                      { name: t('admin.pipeline.paid'),       value: summary.payments.paid_count },
                      { name: t('admin.unpaidStudents'),      value: summary.payments.unpaid_count > summary.total_students ? summary.total_students : summary.payments.unpaid_count },
                    ]} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value">
                      {['#6366f1','#94a3b8','#10b981','#ef4444'].map((color, i) => <Cell key={i} fill={color} />)}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', textAlign: 'center', pointerEvents: 'none' }}>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#1e293b', lineHeight: 1 }}>{summary.total_students}</div>
                  <div style={{ fontSize: '0.65rem', color: '#94a3b8' }}>Total</div>
                </div>
              </div>
              <div className="mt-2">
                {[
                  { label: t('admin.activeStudents'),      value: summary.active_students,       color: '#6366f1' },
                  { label: t('admin.deactivatedStudents'), value: summary.deactivated_students,  color: '#94a3b8' },
                  { label: t('admin.pipeline.paid'),       value: summary.payments.paid_count,   color: '#10b981' },
                  { label: t('admin.unpaidStudents'),      value: summary.payments.unpaid_count, color: '#ef4444' },
                ].map(item => (
                  <div key={item.label} className="d-flex justify-content-between align-items-center mb-1">
                    <div className="d-flex align-items-center gap-2">
                      <div style={{ width: 10, height: 10, borderRadius: '50%', background: item.color, flexShrink: 0 }}></div>
                      <span style={{ fontSize: '0.75rem', color: '#475569' }}>{item.label}</span>
                    </div>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#1e293b' }}>{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Collection Rate ring */}
          <div className="col-lg-6">
            <div className="p-4 rounded-3 h-100 d-flex flex-column align-items-center justify-content-center text-center" style={{ background: '#fff', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
              <div className="fw-bold mb-3" style={{ color: '#1e293b', fontSize: '0.9rem' }}>{t('common.collectionRate')}</div>
              <div style={{ position: 'relative', width: 140, height: 140 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={[
                      { value: parseFloat(summary.payments.collection_rate) },
                      { value: 100 - parseFloat(summary.payments.collection_rate) },
                    ]} cx="50%" cy="50%" innerRadius={48} outerRadius={65} startAngle={90} endAngle={-270} dataKey="value" paddingAngle={0}>
                      <Cell fill={parseFloat(summary.payments.collection_rate) >= 80 ? '#10b981' : parseFloat(summary.payments.collection_rate) >= 50 ? '#f59e0b' : '#ef4444'} />
                      <Cell fill="#f1f5f9" />
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', textAlign: 'center' }}>
                  <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#1e293b' }}>{summary.payments.collection_rate}%</div>
                </div>
              </div>
              <div className="mt-3 w-100">
                <div className="d-flex justify-content-between small text-muted">
                  <span>{t('admin.totalExpected')}</span><strong style={{ color: '#1e293b' }}>{Number(summary.payments.total_expected).toLocaleString()} ETB</strong>
                </div>
                <div className="d-flex justify-content-between small text-muted mt-1">
                  <span>{t('common.collected')}</span><strong style={{ color: '#1e293b' }}>{Number(summary.payments.total_collected).toLocaleString()} ETB</strong>
                </div>
                <div className="d-flex justify-content-between small text-muted mt-1">
                  <span>{t('common.outstanding')}</span><strong style={{ color: '#ef4444' }}>{Number(summary.payments.outstanding).toLocaleString()} ETB</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Pipeline — full width */}
        <div className="row g-3 mb-4">
          <div className="col-12">
            <div className="p-4 rounded-3" ref={pipelineRef} style={{ background: '#fff', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
              <div className="fw-bold mb-3" style={{ color: '#1e293b', fontSize: '0.9rem' }}>
                <i className="bi bi-diagram-3 me-2 text-primary"></i>{t('admin.agreementPipeline')}
              </div>
              <div className="d-flex align-items-center">
                {[
                  { label: t('admin.pipeline.pending'),    value: summary.agreements.pending,       color: '#f59e0b', bg: '#fef3c7', icon: 'bi-hourglass-split',  filter: 'pending' },
                  { label: t('admin.pipeline.verified'),   value: summary.agreements.verified,      color: '#10b981', bg: '#d1fae5', icon: 'bi-check-circle',     filter: 'verified' },
                  { label: t('admin.pipeline.approved'),   value: summary.agreements.cost_assigned, color: '#6366f1', bg: '#e0e7ff', icon: 'bi-calculator',       filter: 'approved' },
                  { label: t('admin.pipeline.paid'),       value: summary.payments.paid_count,      color: '#8b5cf6', bg: '#ede9fe', icon: 'bi-cash-coin',        filter: 'paid' },
                  { label: t('admin.pipeline.gradeGiven'), value: summary.grade_reports.given,      color: '#059669', bg: '#d1fae5', icon: 'bi-mortarboard',      filter: 'grade_given' },
                ].map((step, i, arr) => {
                  const isActive = activeFilter === step.filter;
                  return (
                    <React.Fragment key={step.label}>
                      <div className="text-center flex-fill">
                        <div style={{
                          width: 48, height: 48, borderRadius: '50%', margin: '0 auto 8px',
                          background: isActive ? step.color : step.bg,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          boxShadow: isActive ? `0 0 0 4px ${step.bg}` : 'none',
                          transition: 'all 0.2s',
                        }}>
                          <i className={`bi ${step.icon}`} style={{ color: isActive ? '#fff' : step.color, fontSize: '1.1rem' }}></i>
                        </div>
                        <div style={{ fontSize: '1.3rem', fontWeight: 800, color: step.color }}>{step.value}</div>
                        <div style={{ fontSize: '0.68rem', fontWeight: 600, color: '#64748b' }}>{step.label}</div>
                      </div>
                      {i < arr.length - 1 && (
                        <div style={{ flex: '0 0 24px', height: 2, background: '#e2e8f0', margin: '0 2px 24px' }}></div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

      </>)}

      {/* Revenue Table */}
      {financial && (
        <div className="rounded-3 overflow-hidden mb-4" style={{ background: '#fff', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
          <div className="px-4 py-3 d-flex align-items-center" style={{ borderBottom: '1px solid #f1f5f9', background: '#f8fafc' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              <i className="bi bi-table me-2"></i>{t('admin.revenueByDepartment')}
            </span>
          </div>
          <div className="table-responsive">
            <table className="table mb-0" style={{ fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc' }}>
                  {[t('common.department'), t('common.students'), `${t('common.expected')} (ETB)`, t('common.paid'), t('common.unpaid'), `${t('common.collected')} (ETB)`, `${t('common.outstanding')} (ETB)`, t('common.collectionRate')].map(h => (
                    <th key={h} style={{ padding: '12px 16px', color: '#475569', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em', borderBottom: '2px solid #e2e8f0', whiteSpace: 'nowrap', background: '#f8fafc' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {financial.by_department.map((d, idx) => {
                  const rate = d.expected_revenue > 0 ? ((d.collected_revenue / d.expected_revenue) * 100).toFixed(1) : 0;
                  const unpaid = d.students_with_cost - d.paid_students;
                  const outstanding = parseFloat(d.expected_revenue) - parseFloat(d.collected_revenue);
                  return (
                    <tr key={d.department}
                      style={{ cursor: unpaid > 0 ? 'pointer' : 'default', borderBottom: '1px solid #e2e8f0', transition: 'background 0.12s' }}
                      onClick={() => unpaid > 0 && openUnpaid(d)}
                      onMouseEnter={e => e.currentTarget.style.background = '#f0f4ff'}
                      onMouseLeave={e => e.currentTarget.style.background = ''}>
                      <td style={{ padding: '13px 16px', fontWeight: 700, color: '#1e293b', fontSize: '0.88rem' }}>
                        <div className="d-flex align-items-center gap-2">
                          <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#6366f1', flexShrink: 0 }}></div>
                          {d.department}
                        </div>
                      </td>
                      <td style={{ padding: '13px 16px', color: '#334155', fontWeight: 600, fontSize: '0.88rem' }}>{d.students_with_cost}</td>
                      <td style={{ padding: '13px 16px', color: '#334155', fontWeight: 600, fontSize: '0.88rem' }}>{parseFloat(d.expected_revenue).toLocaleString()}</td>
                      <td style={{ padding: '13px 16px' }}><span style={{ background: '#d1fae5', color: '#065f46', borderRadius: 20, padding: '3px 12px', fontWeight: 700, fontSize: '0.82rem' }}>{d.paid_students}</span></td>
                      <td style={{ padding: '13px 16px' }}>
                        {unpaid > 0 ? <span style={{ background: '#fee2e2', color: '#991b1b', borderRadius: 20, padding: '3px 12px', fontWeight: 700, fontSize: '0.82rem' }}>{unpaid}</span> : <span style={{ color: '#94a3b8', fontWeight: 600 }}>—</span>}
                      </td>
                      <td style={{ padding: '13px 16px', color: '#334155', fontWeight: 600, fontSize: '0.88rem' }}>{parseFloat(d.collected_revenue).toLocaleString()}</td>
                      <td style={{ padding: '13px 16px', fontWeight: 700, fontSize: '0.88rem', color: outstanding > 0 ? '#dc2626' : '#059669' }}>{outstanding.toLocaleString()}</td>
                      <td style={{ padding: '13px 16px', minWidth: 140 }}>
                        <div className="d-flex align-items-center gap-2">
                          <div style={{ flex: 1, height: 6, background: '#e2e8f0', borderRadius: 99, overflow: 'hidden' }}>
                            <div style={{ width: `${rate}%`, height: '100%', background: rate >= 80 ? '#10b981' : rate >= 50 ? '#f59e0b' : '#ef4444', borderRadius: 99 }}></div>
                          </div>
                          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', minWidth: 40 }}>{rate}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr style={{ background: '#f0f4ff', borderTop: '2px solid #c7d2fe', fontWeight: 700 }}>
                  <td style={{ padding: '13px 16px', color: '#1e293b', fontSize: '0.88rem' }}>{t('common.total').toUpperCase()}</td>
                  <td style={{ padding: '13px 16px', color: '#1e293b', fontSize: '0.88rem' }}>{financial.totals.total_with_cost}</td>
                  <td style={{ padding: '13px 16px', color: '#1e293b', fontSize: '0.88rem' }}>{financial.totals.total_expected.toLocaleString()}</td>
                  <td style={{ padding: '13px 16px' }}><span style={{ background: '#d1fae5', color: '#065f46', borderRadius: 20, padding: '3px 12px', fontWeight: 700, fontSize: '0.82rem' }}>{financial.totals.total_paid}</span></td>
                  <td style={{ padding: '13px 16px' }}><span style={{ background: '#fee2e2', color: '#991b1b', borderRadius: 20, padding: '3px 12px', fontWeight: 700, fontSize: '0.82rem' }}>{financial.totals.total_unpaid}</span></td>
                  <td style={{ padding: '13px 16px', color: '#1e293b', fontSize: '0.88rem' }}>{financial.totals.total_collected.toLocaleString()}</td>
                  <td style={{ padding: '13px 16px', color: '#dc2626', fontSize: '0.88rem' }}>{financial.totals.outstanding.toLocaleString()}</td>
                  <td style={{ padding: '13px 16px', color: '#1e293b', fontSize: '0.88rem' }}>{financial.totals.total_expected > 0 ? ((financial.totals.total_collected / financial.totals.total_expected) * 100).toFixed(1) : 0}%</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Unpaid Students Modal */}
      {unpaidModal.show && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content rounded-3 overflow-hidden border-0">
              <div className="modal-header" style={{ background: '#fff7ed', borderBottom: '1px solid #fed7aa' }}>
                <h6 className="modal-title fw-bold" style={{ color: '#9a3412' }}>
                  <i className="bi bi-person-x-fill me-2"></i>
                  {t('admin.unpaidStudentsModal')} — {unpaidModal.dept?.department}
                </h6>
                <button className="btn-close" onClick={() => setUnpaidModal({ show: false, dept: null, students: [], loading: false })}></button>
              </div>
              <div className="modal-body p-0">
                {unpaidModal.loading ? (
                  <div className="text-center py-5"><div className="spinner-border text-primary"></div></div>
                ) : unpaidModal.students.length === 0 ? (
                  <div className="text-center py-5 text-muted">
                    <i className="bi bi-check-circle-fill text-success" style={{ fontSize: '2.5rem' }}></i>
                    <p className="mt-2 mb-0">{t('common.noData')}</p>
                  </div>
                ) : (
                  <table className="table mb-0" style={{ fontSize: '0.85rem' }}>
                    <thead style={{ background: '#f8fafc' }}>
                      <tr>
                        <th style={{ padding: '10px 16px', color: '#64748b', fontWeight: 600, fontSize: '0.72rem', textTransform: 'uppercase' }}>{t('common.student')}</th>
                        <th style={{ padding: '10px 16px', color: '#64748b', fontWeight: 600, fontSize: '0.72rem', textTransform: 'uppercase' }}>{t('common.year')}</th>
                        <th style={{ padding: '10px 16px', color: '#64748b', fontWeight: 600, fontSize: '0.72rem', textTransform: 'uppercase' }}>{t('common.amount')} (ETB)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {unpaidModal.students.map(s => (
                        <tr key={s.student_id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '12px 16px' }}>
                            <div className="fw-semibold" style={{ color: '#1e293b' }}>{s.full_name}</div>
                            <div className="text-muted" style={{ fontSize: '0.75rem' }}>{s.student_id}</div>
                          </td>
                          <td style={{ padding: '12px 16px', color: '#475569' }}>{s.year_of_study}</td>
                          <td style={{ padding: '12px 16px', fontWeight: 700, color: '#ef4444' }}>{parseFloat(s.total_cost).toLocaleString()} ETB</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
              <div className="modal-footer" style={{ background: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
                <span className="text-muted small me-auto"><i className="bi bi-people me-1"></i>{unpaidModal.students.length} {t('common.unpaid')}</span>
                <button className="btn btn-sm btn-secondary" onClick={() => setUnpaidModal({ show: false, dept: null, students: [], loading: false })}>{t('common.close')}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}


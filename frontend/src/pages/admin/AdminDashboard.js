import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import { reportAPI, adminAPI } from '../../services/api';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useTranslation } from 'react-i18next';

const ACTION_COLORS = {
  LOGIN:              { bg: '#d1fae5', color: '#065f46' },
  LOGOUT:             { bg: '#f1f5f9', color: '#475569' },
  SUBMIT_AGREEMENT:   { bg: '#dbeafe', color: '#1e40af' },
  AGREEMENT_VERIFIED: { bg: '#d1fae5', color: '#065f46' },
  AGREEMENT_REJECTED: { bg: '#fee2e2', color: '#991b1b' },
  ASSIGN_COST:        { bg: '#fef3c7', color: '#92400e' },
  RECORD_PAYMENT:     { bg: '#d1fae5', color: '#065f46' },
  GRADE_REPORT_GIVEN: { bg: '#ede9fe', color: '#5b21b6' },
  CREATE_USER:        { bg: '#dbeafe', color: '#1e40af' },
  DELETE_USER:        { bg: '#fee2e2', color: '#991b1b' },
  UPLOAD_STUDENTS:    { bg: '#dbeafe', color: '#1e40af' },
  PASSWORD_RESET_REQUEST: { bg: '#fef3c7', color: '#92400e' },
};

export default function AdminDashboard() {
  const { t } = useTranslation();
  const [summary, setSummary] = useState(null);
  const [recentLogs, setRecentLogs] = useState([]);
  const [passwordResetRequests, setPasswordResetRequests] = useState([]);
  const [allResetRequests, setAllResetRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resettingId, setResettingId] = useState(null);
  const [resetDone, setResetDone] = useState({});
  const navigate = useNavigate();

  const fetchPasswordResetRequests = () => {
    adminAPI.getPasswordResetRequests()
      .then(res => {
        const requests = res.data.requests || [];
        setAllResetRequests(requests);
        setPasswordResetRequests(requests);
      })
      .catch(() => { setPasswordResetRequests([]); setAllResetRequests([]); });
  };

  useEffect(() => {
    setLoading(true);
    Promise.all([
      reportAPI.getSummary({}),
      adminAPI.getLogs({ page: 1, limit: 5 }),
    ]).then(([s, l]) => {
      setSummary(s.data.summary);
      setRecentLogs(l.data.logs || []);
    }).catch(console.error)
      .finally(() => setLoading(false));

    fetchPasswordResetRequests();
  }, []);

  const handleResetPassword = async (req) => {
    setResettingId(req.user_id);
    try {
      await adminAPI.resetPassword(req.user_id, {});
      const defaultPassword = req.role === 'student' ? `BDU@${req.username.toUpperCase()}` : 'BDU@1234';
      toast.success(`${t('admin.passwordReset')}: ${defaultPassword} — ${req.full_name}`);
      setResetDone(prev => ({ ...prev, [req.user_id]: true }));
      setPasswordResetRequests(prev => prev.filter(r => r.user_id !== req.user_id));
      await adminAPI.deletePasswordResetRequest(req.id);
      setTimeout(() => {
        setAllResetRequests(prev => prev.filter(r => r.id !== req.id));
        setResetDone(prev => { const n = {...prev}; delete n[req.user_id]; return n; });
      }, 1500);
    } catch (err) {
      toast.error(err.response?.data?.message || t('common.error'));
    } finally {
      setResettingId(null);
    }
  };

  const cards = summary ? [
    { label: t('admin.totalStudents'),       value: summary.total_students,          icon: 'bi-people-fill',             color: '#dbeafe', iconColor: '#1d4ed8', link: '/admin/students' },
    { label: t('admin.activeStudents'),      value: summary.active_students,         icon: 'bi-person-check-fill',       color: '#dcfce7', iconColor: '#16a34a', link: '/admin/students' },
    { label: t('admin.deactivatedStudents'), value: summary.deactivated_students,    icon: 'bi-person-dash-fill',        color: '#f1f5f9', iconColor: '#64748b', link: '/admin/deactivated' },
    { label: t('admin.pipeline.paid'),       value: summary.payments.paid_count,     icon: 'bi-credit-card-fill',        color: '#ede9fe', iconColor: '#7c3aed', link: '/admin/reports' },
    { label: t('admin.unpaidStudents'),      value: summary.payments.unpaid_count,   icon: 'bi-exclamation-circle-fill', color: '#fee2e2', iconColor: '#dc2626', link: '/admin/reports' },
  ] : [];

  const pipeline = summary ? [
    { label: t('admin.pipeline.pending'),    value: summary.agreements.pending,       color: '#d97706', bg: '#fef3c7', icon: 'bi-hourglass-split', desc: t('admin.pipelineDesc.pending'),    link: '/admin/reports?filter=pending' },
    { label: t('admin.pipeline.verified'),   value: summary.agreements.verified,      color: '#059669', bg: '#d1fae5', icon: 'bi-check-circle',    desc: t('admin.pipelineDesc.verified'),   link: '/admin/reports?filter=verified' },
    { label: t('admin.pipeline.approved'),   value: summary.agreements.cost_assigned, color: '#1d4ed8', bg: '#dbeafe', icon: 'bi-calculator',      desc: t('admin.pipelineDesc.approved'),   link: '/admin/reports?filter=approved' },
    { label: t('admin.pipeline.paid'),       value: summary.payments.paid_count,      color: '#059669', bg: '#d1fae5', icon: 'bi-cash-coin',       desc: t('admin.pipelineDesc.paid'),       link: '/admin/reports?filter=paid' },
    { label: t('admin.pipeline.gradeGiven'), value: summary.grade_reports.given,      color: '#7c3aed', bg: '#ede9fe', icon: 'bi-mortarboard',     desc: t('admin.pipelineDesc.gradeGiven'), link: '/admin/reports?filter=grade_given' },
  ] : [];

  return (
    <Layout title={t('admin.dashboard')}>

      {/* Stat Cards */}
      <div className="row g-3 mb-4">
        {loading ? (
          <div className="col-12 text-center py-4"><div className="spinner-border text-primary"></div></div>
        ) : cards.map(card => (
          <div className="col-md-4 col-lg" key={card.label}>
            <div className="stat-card stat-card-clickable" onClick={() => navigate(card.link)}>
              <div className="stat-icon mb-2" style={{ background: card.color }}>
                <i className={`bi ${card.icon}`} style={{ color: card.iconColor }}></i>
              </div>
              <div className="stat-value" style={{ fontSize: '1.2rem' }}>{card.value}</div>
              <div className="stat-label">{card.label}</div>
            </div>
          </div>
        ))}

        {/* Password Reset Requests Card */}
        {passwordResetRequests.length > 0 && (
          <div className="col-md-6 col-lg-3">
            <div
              className="stat-card stat-card-clickable"
              style={{ borderTop: '3px solid #f59e0b', cursor: 'pointer' }}
              onClick={() => setShowResetModal(true)}
              title={t('admin.passwordResetRequests')}
            >
              <div className="stat-icon mb-2" style={{ background: '#fef3c7' }}>
                <i className="bi bi-key-fill" style={{ color: '#d97706' }}></i>
              </div>
              <div className="stat-value" style={{ fontSize: '1.2rem' }}>
                {passwordResetRequests.length}
                <span className="badge bg-warning text-dark ms-2" style={{ fontSize: '0.65rem', verticalAlign: 'middle' }}>
                  {t('common.pending')}
                </span>
              </div>
              <div className="stat-label">{t('admin.passwordResetRequests')}</div>
            </div>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      {summary && (
        <div className="form-card mb-4">
          <h6 className="fw-semibold mb-2">{t('common.quickActions')}</h6>
          <div className="d-flex flex-wrap gap-2">
            <Link to="/admin/users" className="btn btn-primary btn-sm"><i className="bi bi-people me-1"></i>{t('common.users')}</Link>
            <Link to="/admin/students" className="btn btn-outline-primary btn-sm"><i className="bi bi-person-badge me-1"></i>{t('common.students')}</Link>
            <Link to="/admin/departments" className="btn btn-outline-info btn-sm"><i className="bi bi-building me-1"></i>{t('nav.departments')}</Link>
            <Link to="/admin/reports" className="btn btn-outline-success btn-sm"><i className="bi bi-graph-up me-1"></i>{t('common.reports')}</Link>
            <Link to="/admin/logs" className="btn btn-outline-secondary btn-sm"><i className="bi bi-journal-text me-1"></i>{t('admin.activityLogs')}</Link>
          </div>
        </div>
      )}

      {/* Recent Activity */}
      <div className="table-card">
        <div className="table-header">
          <h6>{t('admin.recentActivity')}</h6>
          <Link to="/admin/logs" className="btn btn-sm btn-outline-secondary">
            <i className="bi bi-journal-text me-1"></i>{t('admin.viewAllLogs')}
          </Link>
        </div>
        <div className="table-responsive">
          <table className="table mb-0">
            <thead>
              <tr>
                <th>{t('common.date')}</th>
                <th>{t('common.user')}</th>
                <th>{t('common.role')}</th>
                <th>{t('admin.action')}</th>
                <th>{t('common.status')}</th>
              </tr>
            </thead>
            <tbody>
              {recentLogs.length === 0 ? (
                <tr><td colSpan={5} className="text-center text-muted py-3 small">{t('common.noData')}</td></tr>
              ) : recentLogs.map(log => {
                const style = ACTION_COLORS[log.action] || { bg: '#f1f5f9', color: '#475569' };
                return (
                  <tr key={log.id}>
                    <td className="text-muted small" style={{ whiteSpace: 'nowrap' }}>{new Date(log.created_at).toLocaleString()}</td>
                    <td>
                      <div className="fw-semibold small">{log.full_name || 'System'}</div>
                      <div className="text-muted" style={{ fontSize: '0.72rem' }}>{log.username}</div>
                    </td>
                    <td><span className="badge bg-light text-dark border" style={{ fontSize: '0.7rem' }}>{log.role?.replace(/_/g, ' ') || '—'}</span></td>
                    <td>
                      <span style={{ background: style.bg, color: style.color, padding: '0.2rem 0.55rem', borderRadius: 20, fontSize: '0.7rem', fontWeight: 700 }}>
                        {log.action?.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="text-muted small">{log.description || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Password Reset Requests Modal */}
      {showResetModal && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header" style={{ borderBottom: '2px solid #fef3c7' }}>
                <div className="d-flex align-items-center gap-2">
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <i className="bi bi-key-fill text-warning"></i>
                  </div>
                  <div>
                    <h6 className="modal-title fw-bold mb-0">{t('admin.passwordResetRequests')}</h6>
                    <small className="text-muted">{allResetRequests.length} &bull; {passwordResetRequests.length} {t('common.pending')}</small>
                  </div>
                </div>
                <button className="btn-close" onClick={() => setShowResetModal(false)}></button>
              </div>
              <div className="modal-body p-0">
                <table className="table mb-0">
                  <thead style={{ background: '#f7fafc' }}>
                    <tr>
                      <th className="ps-3">{t('common.user')}</th>
                      <th>{t('common.role')}</th>
                      <th>{t('common.date')}</th>
                      <th>{t('common.status')}</th>
                      <th>{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allResetRequests.map(req => {
                      const isDone = resetDone[req.user_id];
                      return (
                        <tr key={req.id} style={{ opacity: isDone ? 0.6 : 1 }}>
                          <td className="ps-3">
                            <div className="fw-semibold small">{req.full_name}</div>
                            <div className="text-muted" style={{ fontSize: '0.72rem' }}>@{req.username}</div>
                          </td>
                          <td>
                            <span className="badge bg-light text-dark border" style={{ fontSize: '0.7rem' }}>
                              {req.role?.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="text-muted small">{new Date(req.created_at).toLocaleString()}</td>
                          <td>
                            {isDone ? (
                              <span className="badge bg-success">{t('admin.done')}</span>
                            ) : (
                              <span className="badge bg-warning text-dark">{t('common.pending')}</span>
                            )}
                          </td>
                          <td>
                            {isDone ? (
                              <span className="text-muted small"><i className="bi bi-check-circle-fill text-success me-1"></i>{t('admin.done')}</span>
                            ) : (
                              <button
                                className="btn btn-sm btn-warning text-white"
                                disabled={resettingId === req.user_id}
                                onClick={() => handleResetPassword(req)}
                              >
                                {resettingId === req.user_id ? (
                                  <><span className="spinner-border spinner-border-sm me-1"></span>{t('admin.resetting')}</>
                                ) : (
                                  <><i className="bi bi-key me-1"></i>{t('admin.resetPassword')} {req.role === 'student' ? `BDU@${req.username.toUpperCase()}` : 'BDU@1234'}</>
                                )}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="modal-footer border-0">
                <small className="text-muted me-auto">
                  <i className="bi bi-info-circle me-1"></i>
                  Officers: <code>BDU@1234</code> &nbsp;|&nbsp; Students: <code>BDU@[StudentID]</code>
                </small>
                <button className="btn btn-sm btn-outline-secondary" onClick={() => setShowResetModal(false)}>{t('common.close')}</button>
              </div>
            </div>
          </div>
        </div>
      )}

    </Layout>
  );
}

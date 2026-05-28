import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import StatusBadge from '../../components/Common/StatusBadge';
import { agreementAPI, registrarAPI } from '../../services/api';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function FacultyDashboard() {
  const { t } = useTranslation();
  const [stats, setStats] = useState({ pending: 0, verified: 0, total: 0 });
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      agreementAPI.getAll({ status: 'PENDING', limit: 1 }),
      agreementAPI.getAll({ status: 'VERIFIED', limit: 1 }),
      registrarAPI.getStudents({ limit: 1 }),
      agreementAPI.getAll({ limit: 5, page: 1 }),
    ]).then(([p, v, s, recent]) => {
      setStats({
        pending: p.data.pagination.total,
        verified: v.data.pagination.total,
        total: s.data.pagination.total,
      });
      setRecent(recent.data.agreements || []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const cards = [
    { label: t('faculty.pendingReview'), value: stats.pending, icon: 'bi-hourglass-split', color: '#fef3c7', iconColor: '#d97706', link: '/faculty/agreements?status=PENDING' },
    { label: t('faculty.verifiedCount'), value: stats.verified, icon: 'bi-check-circle', color: '#d1fae5', iconColor: '#059669', link: '/faculty/verified-agreements' },
    { label: t('faculty.totalStudents'), value: stats.total, icon: 'bi-people', color: '#dbeafe', iconColor: '#1e40af', link: '/faculty/students' },
  ];

  return (
    <Layout title={t('faculty.dashboard')}>
      {/* Stat Cards */}
      <div className="row g-3 mb-4">
        {cards.map(card => (
          <div className="col-md-4" key={card.label}>
            <div className="stat-card stat-card-clickable" onClick={() => navigate(card.link)}
              title={`${t('common.view')} ${card.label}`}>
              <div className="d-flex align-items-center gap-3">
                <div className="stat-icon" style={{ background: card.color }}>
                  <i className={`bi ${card.icon}`} style={{ color: card.iconColor }}></i>
                </div>
                <div>
                  <div className="stat-label">{card.label}</div>
                  <div className="stat-value">{loading ? '...' : card.value}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="row g-3">
        {/* Quick Actions */}
        <div className="col-md-4">
          <div className="form-card h-100">
            <h6 className="fw-semibold mb-3">{t('common.quickActions')}</h6>
            <div className="d-flex flex-column gap-2">
              <Link to="/faculty/agreements" className="btn btn-primary">
                <i className="bi bi-file-earmark-check me-2"></i>{t('faculty.reviewAgreements')}
              </Link>
              <Link to="/faculty/verified-agreements" className="btn btn-success">
                <i className="bi bi-check-circle me-2"></i>{t('faculty.verifiedAgreements')}
              </Link>
              <Link to="/faculty/students" className="btn btn-outline-primary">
                <i className="bi bi-people me-2"></i>{t('nav.studentsNav')}
              </Link>
            </div>
          </div>
        </div>

        {/* Recent Activities */}
        <div className="col-md-8">
          <div className="table-card">
            <div className="table-header">
              <h6>{t('faculty.recentActivities')}</h6>
              <Link to="/faculty/agreements" className="btn btn-sm btn-outline-primary">
                {t('admin.viewAllLogs')}
              </Link>
            </div>
            {loading ? (
              <div className="text-center py-4">
                <div className="spinner-border spinner-border-sm text-primary"></div>
              </div>
            ) : recent.length === 0 ? (
              <div className="empty-state">
                <i className="bi bi-inbox"></i>
                {t('faculty.noAgreementsFound')}
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table mb-0">
                  <thead>
                    <tr>
                      <th>{t('common.student')}</th>
                      <th>{t('common.department')}</th>
                      <th>{t('common.status')}</th>
                      <th>{t('faculty.submittedLabel')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map(a => (
                      <tr key={a.id}>
                        <td>
                          <div className="fw-semibold">{a.full_name}</div>
                          <div className="text-muted small">{a.student_number}</div>
                        </td>
                        <td>
                          <span className="badge bg-light text-dark border">
                            <i className="bi bi-building me-1"></i>{a.department}
                          </span>
                        </td>
                        <td><StatusBadge status={a.status} /></td>
                        <td className="text-muted small">
                          {a.submitted_at ? new Date(a.submitted_at).toLocaleDateString() : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}

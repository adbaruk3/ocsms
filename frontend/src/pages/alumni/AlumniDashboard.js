import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import { Link } from 'react-router-dom';
import { alumniAPI } from '../../services/api';
import { useTranslation } from 'react-i18next';

export default function AlumniDashboard() {
  const { t } = useTranslation();
  const [stats, setStats] = useState({ totalPaid: 0, totalGiven: 0 });
  const [recentGiven, setRecentGiven] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      alumniAPI.getPaidStudents({}),
      alumniAPI.getGivenReports ? alumniAPI.getGivenReports({}) : Promise.resolve({ data: { reports: [] } }),
    ])
      .then(([paidRes, givenRes]) => {
        const paid = paidRes.data.students || [];
        const given = givenRes.data.reports || [];
        const pending = paid.filter(s => s.status !== 'GIVEN');
        setStats({ totalPaid: pending.length, totalGiven: given.length });
        setRecentGiven(given.slice(0, 5));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const statCards = [
    { label: t('alumni.pendingPaidStudents'), value: loading ? '...' : stats.totalPaid, icon: 'bi-hourglass-split', color: '#fef3c7', iconColor: '#d97706' },
    { label: t('alumni.totalGiven'), value: loading ? '...' : stats.totalGiven, icon: 'bi-mortarboard', color: '#ede9fe', iconColor: '#7c3aed' },
  ];

  return (
    <Layout title={t('alumni.dashboard')}>
      {/* Stat Cards */}
      <div className="row g-3 mb-4">
        {statCards.map(card => (
          <div className="col-md-6" key={card.label}>
            <div className="stat-card">
              <div className="d-flex align-items-center gap-3">
                <div className="stat-icon" style={{ background: card.color }}>
                  <i className={`bi ${card.icon}`} style={{ color: card.iconColor }}></i>
                </div>
                <div>
                  <div className="stat-label">{card.label}</div>
                  <div className="stat-value">{card.value}</div>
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
              <Link to="/alumni/paid-students" className="btn btn-primary">
                <i className="bi bi-people me-2"></i>{t('alumni.paidStudents')}
              </Link>
              <Link to="/alumni/given-reports" className="btn btn-outline-primary">
                <i className="bi bi-mortarboard me-2"></i>{t('alumni.givenReports')}
              </Link>
            </div>
          </div>
        </div>

        {/* Recent Given Reports */}
        <div className="col-md-8">
          <div className="table-card">
            <div className="table-header">
              <h6>{t('alumni.recentGivenReports')}</h6>
              <Link to="/alumni/given-reports" className="btn btn-sm btn-outline-primary">
                {t('admin.viewAllLogs')}
              </Link>
            </div>
            {loading ? (
              <div className="text-center py-4">
                <div className="spinner-border spinner-border-sm text-primary"></div>
              </div>
            ) : recentGiven.length === 0 ? (
              <div className="empty-state">
                <i className="bi bi-inbox"></i>
                {t('alumni.noGivenReports')}
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table mb-0">
                  <thead>
                    <tr>
                      <th>{t('common.student')}</th>
                      <th>{t('common.department')}</th>
                      <th>{t('alumni.givenDate')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentGiven.map(r => (
                      <tr key={r.id}>
                        <td>
                          <div className="fw-semibold">{r.full_name}</div>
                          <div className="text-muted small">{r.student_number}</div>
                        </td>
                        <td><span className="badge bg-light text-dark border"><i className="bi bi-building me-1"></i>{r.department}</span></td>
                        <td>
                          <span className="status-badge badge-given">
                            <i className="bi bi-check-circle-fill me-1"></i>
                            {r.given_at ? new Date(r.given_at).toLocaleDateString() : '—'}
                          </span>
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

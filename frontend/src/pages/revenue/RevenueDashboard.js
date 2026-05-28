import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import { Link, useNavigate } from 'react-router-dom';
import { paymentAPI } from '../../services/api';
import { useTranslation } from 'react-i18next';

export default function RevenueDashboard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ total: 0, today: 0, pending: 0 });
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      paymentAPI.getAll({ limit: 5, page: 1 }),
      paymentAPI.getUnpaid({}),
    ])
      .then(([paidRes, unpaidRes]) => {
        const payments = paidRes.data.payments || [];
        const pagination = paidRes.data.pagination || {};
        const unpaid = unpaidRes.data.students || [];
        const today = new Date().toISOString().split('T')[0];
        const todayCount = payments.filter(p =>
          p.payment_date?.split('T')[0] === today
        ).length;
        setStats({
          total: pagination.total || payments.length,
          today: todayCount,
          pending: unpaid.length,
        });
        setRecent(payments);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const statCards = [
    { label: t('revenue.totalPayments'), value: loading ? '...' : stats.total, icon: 'bi-receipt', color: '#dbeafe', iconColor: '#1d4ed8', link: '/revenue/payments' },
    { label: t('revenue.todayPayments'), value: loading ? '...' : stats.today, icon: 'bi-calendar-check', color: '#d1fae5', iconColor: '#059669', link: '/revenue/payments' },
    { label: t('revenue.pendingPayments'), value: loading ? '...' : stats.pending, icon: 'bi-hourglass-split', color: '#fef3c7', iconColor: '#d97706', link: '/revenue/unpaid' },
  ];

  return (
    <Layout title={t('revenue.dashboard')}>
      {/* Stat Cards */}
      <div className="row g-3 mb-4">
        {statCards.map(card => (
          <div className="col-md-4" key={card.label}>
            <div className="stat-card stat-card-clickable" onClick={() => navigate(card.link)}>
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
              <Link to="/revenue/unpaid" className="btn btn-primary">
                <i className="bi bi-cash-coin me-2"></i>{t('revenue.recordPayment')}
              </Link>
              <Link to="/revenue/payments" className="btn btn-outline-primary">
                <i className="bi bi-receipt me-2"></i>{t('revenue.paymentRecords')}
              </Link>
            </div>
          </div>
        </div>

        {/* Recent Payments */}
        <div className="col-md-8">
          <div className="table-card">
            <div className="table-header">
              <h6>{t('revenue.recentPayments')}</h6>
              <Link to="/revenue/payments" className="btn btn-sm btn-outline-primary">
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
                {t('revenue.noPaymentsYet')}
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table mb-0">
                  <thead>
                    <tr>
                      <th>{t('common.student')}</th>
                      <th>{t('common.department')}</th>
                      <th className="text-end">{t('revenue.totalAmount')}</th>
                      <th>{t('revenue.paymentDate')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map(p => (
                      <tr key={p.id}>
                        <td>
                          <div className="fw-semibold">{p.full_name}</div>
                          <div className="text-muted small">{p.student_number}</div>
                        </td>
                        <td><span className="badge bg-light text-dark border"><i className="bi bi-building me-1"></i>{p.department}</span></td>
                        <td className="text-end fw-semibold text-success">{parseFloat(p.amount_paid || 0).toLocaleString()} ETB</td>
                        <td className="text-muted small">{p.payment_date ? new Date(p.payment_date).toLocaleDateString() : '—'}</td>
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

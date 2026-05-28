import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import { costAPI, reportAPI } from '../../services/api';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function CostOfficerDashboard() {
  const { t } = useTranslation();
  const [report, setReport] = useState(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [verifiedCount, setVerifiedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      reportAPI.getFinancial(),
      costAPI.getVerifiedAgreements(),
      costAPI.getAssignedCosts(),
    ]).then(([r, v, a]) => {
      setReport(r.data.report);
      setPendingCount(v.data.agreements.length);
      setVerifiedCount(a.data.costs.length);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const cards = [
    { label: t('costOfficer.pendingAssignments'), value: pendingCount, icon: 'bi-hourglass-split', color: '#fef3c7', iconColor: '#d97706', link: '/cost-officer/agreements' },
    { label: t('costOfficer.expectedRevenue'), value: report ? `${parseFloat(report.totals.total_expected).toLocaleString()} ETB` : '0 ETB', icon: 'bi-cash-stack', color: '#dbeafe', iconColor: '#1d4ed8', link: '/cost-officer/reports' },
    { label: t('costOfficer.collectedRevenue'), value: report ? `${parseFloat(report.totals.total_collected).toLocaleString()} ETB` : '0 ETB', icon: 'bi-check-circle', color: '#d1fae5', iconColor: '#059669', link: '/cost-officer/reports' },
    { label: t('costOfficer.outstandingRevenue'), value: report ? `${Math.max(0, parseFloat(report.totals.total_expected) - parseFloat(report.totals.total_collected)).toLocaleString()} ETB` : '0 ETB', icon: 'bi-exclamation-circle', color: '#fee2e2', iconColor: '#dc2626', link: '/cost-officer/reports' },
    { label: t('costOfficer.verifiedStudentsCount'), value: verifiedCount, icon: 'bi-check-circle-fill', color: '#d1fae5', iconColor: '#059669', link: '/cost-officer/verified-students' },
  ];

  return (
    <Layout title={t('costOfficer.dashboard')}>
      {/* Row 1: Revenue cards */}
      <div className="row g-3 mb-3">
        {cards.slice(1, 4).map(card => (
          <div className="col-md-4" key={card.label}>
            <div className="stat-card stat-card-clickable" onClick={() => navigate(card.link)} title={card.label}>
              <div className="d-flex align-items-center gap-3">
                <div className="stat-icon" style={{ background: card.color, flexShrink: 0 }}>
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
      {/* Row 2: Pending + Assigned Students */}
      <div className="row g-3 mb-4">
        {[cards[0], cards[4]].map(card => (
          <div className="col-md-6" key={card.label}>
            <div className="stat-card stat-card-clickable" onClick={() => navigate(card.link)} title={card.label}>
              <div className="d-flex align-items-center gap-3">
                <div className="stat-icon" style={{ background: card.color, flexShrink: 0 }}>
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
        <div className="col-md-6">
          <div className="form-card">
            <h6 className="fw-semibold mb-3">{t('common.quickActions')}</h6>
            <div className="d-flex flex-wrap gap-2">
              <Link to="/cost-officer/agreements" className="btn btn-primary">
                <i className="bi bi-calculator me-2"></i>{t('costOfficer.assignCosts')}
              </Link>
              <Link to="/cost-officer/verified-students" className="btn btn-success">
                <i className="bi bi-check-circle me-2"></i>{t('costOfficer.verifiedStudents')}
              </Link>
              <Link to="/cost-officer/reports" className="btn btn-outline-primary">
                <i className="bi bi-bar-chart me-2"></i>{t('common.reports')}
              </Link>
            </div>
          </div>
        </div>
        {report && (
          <div className="col-md-6">
            <div className="form-card">
              <h6 className="fw-semibold mb-3">{t('costOfficer.collectionRateLabel')}</h6>
              <div className="d-flex justify-content-between mb-1">
                <small className="text-muted">{t('common.collectionRate')}</small>
                <small className="fw-semibold">
                  {report.totals.total_expected > 0
                    ? ((report.totals.total_collected / report.totals.total_expected) * 100).toFixed(1)
                    : 0}%
                </small>
              </div>
              <div className="progress" style={{ height: 10, borderRadius: 5 }}>
                <div className="progress-bar bg-success" style={{
                  width: `${report.totals.total_expected > 0
                    ? (report.totals.total_collected / report.totals.total_expected) * 100
                    : 0}%`
                }}></div>
              </div>
              <div className="d-flex justify-content-between mt-2">
                <small className="text-muted">{t('common.collected')}: {parseFloat(report.totals.total_collected || 0).toLocaleString()} ETB</small>
                <small className="text-muted">{t('common.expected')}: {parseFloat(report.totals.total_expected || 0).toLocaleString()} ETB</small>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

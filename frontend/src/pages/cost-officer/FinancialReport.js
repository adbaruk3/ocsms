import React, { useEffect, useState, useRef } from 'react';
import Layout from '../../components/Layout/Layout';
import { reportAPI } from '../../services/api';
import { useTranslation } from 'react-i18next';

export default function FinancialReport() {
  const { t } = useTranslation();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [highlight, setHighlight] = useState(null); // 'paid' | 'unpaid' | null
  const tableRef = useRef(null);

  useEffect(() => {
    reportAPI.getFinancial()
      .then(res => setReport(res.data.report))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleCardClick = (filter) => {
    setHighlight(prev => prev === filter ? null : filter);
    setTimeout(() => {
      tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  if (loading) return (
    <Layout title={t('costOfficer.financialReportTitle')}>
      <div className="text-center py-5"><div className="spinner-border text-primary"></div></div>
    </Layout>
  );

  return (
    <Layout title={t('costOfficer.financialReportTitle')}>
      {report && (
        <>
          <div className="row g-3 mb-4">
            {[
              { labelKey: 'costOfficer.totalExpectedLabel',   value: `${parseFloat(report.totals.total_expected).toLocaleString()} ETB`,  color: '#dbeafe', iconColor: '#1d4ed8', icon: 'bi-cash-stack',        filter: null },
              { labelKey: 'costOfficer.totalCollectedLabel',  value: `${parseFloat(report.totals.total_collected).toLocaleString()} ETB`, color: '#d1fae5', iconColor: '#059669', icon: 'bi-check-circle',      filter: null },
              { labelKey: 'costOfficer.outstandingLabel',     value: `${parseFloat(report.totals.outstanding).toLocaleString()} ETB`,     color: '#fee2e2', iconColor: '#dc2626', icon: 'bi-exclamation-circle', filter: null },
              { labelKey: 'costOfficer.totalAssignedStudents',value: report.totals.total_with_cost,                                       color: '#ede9fe', iconColor: '#7c3aed', icon: 'bi-people',             filter: null },
              { labelKey: 'costOfficer.paidStudents',         value: report.totals.total_paid,                                            color: '#d1fae5', iconColor: '#059669', icon: 'bi-person-check',      filter: 'paid' },
              { labelKey: 'costOfficer.unpaidStudents',       value: report.totals.total_unpaid,                                          color: '#fee2e2', iconColor: '#dc2626', icon: 'bi-person-x',          filter: 'unpaid' },
            ].map(card => (
              <div className="col-md" key={card.labelKey}>
                <div
                  className={`stat-card ${card.filter ? 'stat-card-clickable' : ''}`}
                  onClick={() => card.filter && handleCardClick(card.filter)}
                  style={{
                    outline: highlight === card.filter && card.filter ? `2px solid ${card.iconColor}` : 'none',
                    background: highlight === card.filter && card.filter ? card.color : '#fff',
                    cursor: card.filter ? 'pointer' : 'default',
                  }}
                  title={card.filter ? `${t(card.labelKey)}` : undefined}
                >
                  <div className="stat-icon mb-2" style={{ background: card.filter && highlight === card.filter ? '#fff' : card.color }}>
                    <i className={`bi ${card.icon}`} style={{ color: card.iconColor }}></i>
                  </div>
                  <div className="stat-value" style={{ fontSize: '1rem' }}>{card.value}</div>
                  <div className="stat-label">{t(card.labelKey)}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="table-card" ref={tableRef}>
            <div className="table-header">
              <h6>{t('costOfficer.revenueByDepartment')}</h6>
              {highlight && (
                <div className="d-flex align-items-center gap-2">
                  <span className={`badge ${highlight === 'paid' ? 'bg-success' : 'bg-danger'}`}>
                    {highlight === 'paid' ? t('costOfficer.showingPaid') : t('costOfficer.showingUnpaid')}
                  </span>
                  <button className="btn btn-sm btn-outline-secondary" onClick={() => setHighlight(null)}>
                    <i className="bi bi-x-circle me-1"></i>{t('common.clear')}
                  </button>
                </div>
              )}
            </div>
            <div className="table-responsive">
              <table className="table mb-0">
                <thead>
                  <tr>
                    <th>{t('common.department')}</th>
                    <th>{t('costOfficer.students')}</th>
                    <th>{t('costOfficer.expectedETB')}</th>
                    <th>{t('common.paid')}</th>
                    <th>{t('costOfficer.collectedETB')}</th>
                    <th>{t('common.collectionRate')}</th>
                  </tr>
                </thead>
                <tbody>
                  {report.by_department
                    .filter(d => {
                      if (highlight === 'paid') return d.paid_students > 0;
                      if (highlight === 'unpaid') return (d.students_with_cost - d.paid_students) > 0;
                      return true;
                    })
                    .map(d => {
                      const rate = d.expected_revenue > 0
                        ? ((d.collected_revenue / d.expected_revenue) * 100).toFixed(1)
                        : 0;
                      const unpaid = d.students_with_cost - d.paid_students;
                      return (
                        <tr key={d.department}
                          style={{ background: highlight === 'unpaid' && unpaid > 0 ? '#fff5f5' : highlight === 'paid' && d.paid_students > 0 ? '#f0fdf4' : undefined }}>
                          <td className="fw-semibold">{d.department}</td>
                          <td>{d.students_with_cost}</td>
                          <td>{parseFloat(d.expected_revenue).toLocaleString()}</td>
                          <td><span className="text-success fw-semibold">{d.paid_students}</span></td>
                          <td>{parseFloat(d.collected_revenue).toLocaleString()}</td>
                          <td>
                            <div className="d-flex align-items-center gap-2">
                              <div className="progress flex-grow-1" style={{ height: 6 }}>
                                <div className="progress-bar bg-success" style={{ width: `${rate}%` }}></div>
                              </div>
                              <small>{rate}%</small>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </Layout>
  );
}

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import Layout from '../../components/Layout/Layout';
import StatusBadge from '../../components/Common/StatusBadge';
import { agreementAPI } from '../../services/api';

export default function PaymentStatus() {
  const { t } = useTranslation();
  const [agreement, setAgreement] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    agreementAPI.getMy()
      .then(res => setAgreement(res.data.agreement))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <Layout title={t('nav.paymentStatus')}>
      <div className="text-center py-5"><div className="spinner-border text-primary"></div></div>
    </Layout>
  );

  // No agreement yet
  if (!agreement) return (
    <Layout title={t('nav.paymentStatus')}>
      <div className="row justify-content-center">
        <div className="col-lg-6">
          <div className="form-card text-center py-5">
            <i className="bi bi-receipt text-muted" style={{ fontSize: '3rem' }}></i>
            <h6 className="mt-3 text-muted">{t('student.noAgreementYet')}</h6>
            <p className="text-muted small mb-4">{t('student.costNotAssignedMsg')}</p>
            <Link to="/student/agreement" className="btn btn-primary btn-sm">
              <i className="bi bi-file-plus me-2"></i>{t('student.submitAgreementBtn')}
            </Link>
          </div>
        </div>
      </div>
    </Layout>
  );

  // Agreement not yet approved / cost not assigned
  const hasCost = agreement.total_cost > 0;
  const isPaid = !!agreement.payment_id;

  return (
    <Layout title={t('nav.paymentStatus')}>
      <div className="row justify-content-center">
        <div className="col-lg-7">

          {/* Payment Status Card */}
          <div className="form-card mb-4">
            <div className="d-flex align-items-center justify-content-between mb-4 pb-2 border-bottom">
              <h6 className="fw-semibold mb-0">
                <i className="bi bi-receipt me-2 text-primary"></i>{t('nav.paymentStatus')}
              </h6>
              <StatusBadge status={isPaid ? 'PAID' : agreement.status} />
            </div>

            {/* Not yet approved */}
            {!hasCost ? (
              <div className="text-center py-4">
                <i className="bi bi-hourglass-split text-muted" style={{ fontSize: '2.5rem' }}></i>
                <h6 className="mt-3 text-muted">{t('student.costNotAssigned')}</h6>
                <p className="text-muted small">{t('student.costNotAssignedMsg')}</p>
              </div>
            ) : (
              <>
                {/* Amount Summary */}
                <div className="row g-3 mb-4">
                  <div className="col-6">
                    <div className="p-3 rounded text-center" style={{ background: '#f0f4f8' }}>
                      <div className="text-muted small mb-1">{t('student.totalAmount')}</div>
                      <div className="fw-bold text-primary" style={{ fontSize: '1.3rem' }}>
                        {parseFloat(agreement.total_cost).toLocaleString()}
                        <span className="text-muted small ms-1">{t('common.etb')}</span>
                      </div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="p-3 rounded text-center" style={{ background: isPaid ? '#d1fae5' : '#fef3c7' }}>
                      <div className="text-muted small mb-1">{t('common.status')}</div>
                      <div className="fw-bold" style={{ fontSize: '1.1rem', color: isPaid ? '#065f46' : '#92400e' }}>
                        {isPaid
                          ? <><i className="bi bi-check-circle-fill me-1"></i>{t('common.paid')}</>
                          : <><i className="bi bi-clock me-1"></i>{t('common.pending')}</>
                        }
                      </div>
                    </div>
                  </div>
                </div>

                {/* Payment Details (if paid) */}
                {isPaid ? (
                  <div className="p-4 rounded" style={{ background: '#d1fae5', border: '1px solid #a7f3d0' }}>
                    <div className="d-flex align-items-center gap-2 mb-3">
                      <div style={{ width: 40, height: 40, borderRadius: 10, background: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <i className="bi bi-check-lg text-white" style={{ fontSize: '1.2rem' }}></i>
                      </div>
                      <div>
                        <div className="fw-bold text-success">{t('common.paid')}</div>
                        <div className="text-muted small">{new Date(agreement.payment_date).toLocaleDateString()}</div>
                      </div>
                    </div>
                    <div className="row g-2">
                      {[
                        { label: t('revenue.totalAmount'), value: `${parseFloat(agreement.amount_paid || agreement.total_cost).toLocaleString()} ${t('common.etb')}` },
                        { label: t('revenue.paymentDate'), value: new Date(agreement.payment_date).toLocaleDateString() },
                        { label: t('revenue.receiptNumber'), value: agreement.receipt_number || '—' },
                        { label: t('revenue.bankReference'), value: agreement.bank_reference || '—' },
                      ].map(({ label, value }) => (
                        <div className="col-6" key={label}>
                          <div className="text-muted" style={{ fontSize: '0.75rem' }}>{label}</div>
                          <div className="fw-semibold small">{value}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  /* Pending payment instructions */
                  <div className="p-4 rounded" style={{ background: '#fef3c7', border: '1px solid #fde68a' }}>
                    <div className="d-flex align-items-start gap-3">
                      <i className="bi bi-info-circle-fill text-warning mt-1" style={{ fontSize: '1.2rem' }}></i>
                      <div>
                        <div className="fw-semibold mb-1" style={{ color: '#92400e' }}>{t('common.pending')}</div>
                        <p className="mb-0 small" style={{ color: '#78350f' }}>{t('student.paymentPending')}</p>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Grade Report Status */}
          {isPaid && (
            <div className="form-card">
              <h6 className="fw-semibold mb-3">
                <i className="bi bi-mortarboard me-2 text-primary"></i>{t('student.gradeReportStatus')}
              </h6>
              <div className="d-flex align-items-center gap-3">
                <StatusBadge status={agreement.grade_report_status || 'PENDING'} />
                <span className="text-muted small">
                  {agreement.grade_report_status === 'GIVEN'
                    ? t('alumni.reportGiven')
                    : t('common.pendingPayment')}
                </span>
              </div>
            </div>
          )}

        </div>
      </div>
    </Layout>
  );
}

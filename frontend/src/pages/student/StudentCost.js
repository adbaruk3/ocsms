import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Layout from '../../components/Layout/Layout';
import { agreementAPI } from '../../services/api';

export default function StudentCost() {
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
    <Layout title={t('student.myCost')}>
      <div className="text-center py-5"><div className="spinner-border text-primary"></div></div>
    </Layout>
  );

  const hasCost = agreement?.status === 'APPROVED' || agreement?.total_cost > 0;

  return (
    <Layout title={t('student.myCost')}>
      <div className="row justify-content-center">
        <div className="col-lg-7">
          {!hasCost ? (
            <div className="form-card text-center py-5">
              <i className="bi bi-calculator text-muted" style={{ fontSize: '3rem' }}></i>
              <h6 className="mt-3 text-muted">{t('student.costNotAssigned')}</h6>
              <p className="text-muted small">{t('student.costNotAssignedMsg')}</p>
            </div>
          ) : (
            <div className="form-card">
              <h6 className="fw-semibold mb-4 pb-2 border-bottom">
                <i className="bi bi-calculator me-2 text-primary"></i>{t('student.costBreakdownTitle')}
              </h6>
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>{t('common.costItem')}</th>
                      <th className="text-end">{t('common.amount')} ({t('common.etb')})</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { label: t('student.educationFee'), value: agreement.education_fee, icon: 'bi-book' },
                      { label: t('student.foodFee'), value: agreement.food_fee, icon: 'bi-cup-hot' },
                      { label: t('student.dormitoryFee'), value: agreement.dormitory_fee, icon: 'bi-house' },
                      { label: t('student.exitExamFee'), value: agreement.exit_exam_fee, icon: 'bi-pencil-square' },
                    ].map(({ label, value, icon }) => (
                      <tr key={label}>
                        <td><i className={`bi ${icon} me-2 text-muted`}></i>{label}</td>
                        <td className="text-end">{parseFloat(value || 0).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr style={{ background: '#f7fafc' }}>
                      <td className="fw-bold">{t('student.totalAmount')}</td>
                      <td className="text-end fw-bold text-primary" style={{ fontSize: '1.1rem' }}>
                        {parseFloat(agreement.total_cost).toLocaleString()} {t('common.etb')}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {agreement.payment_id ? (
                <div className="alert alert-success mt-3 mb-0">
                  <i className="bi bi-check-circle-fill me-2"></i>
                  {t('student.paymentRecorded')} <strong>{parseFloat(agreement.amount_paid).toLocaleString()} {t('common.etb')}</strong> {t('student.recordedOn')} {new Date(agreement.payment_date).toLocaleDateString()}.
                  {agreement.receipt_number && <span> {t('student.receiptLabel')} <code>{agreement.receipt_number}</code></span>}
                </div>
              ) : (
                <div className="alert alert-warning mt-3 mb-0">
                  <i className="bi bi-exclamation-circle me-2"></i>
                  {t('student.paymentPending')}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Layout from '../../components/Layout/Layout';
import StatusBadge from '../../components/Common/StatusBadge';
import { agreementAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';

export default function StudentDashboard() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [agreement, setAgreement] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    agreementAPI.getMy()
      .then(res => setAgreement(res.data.agreement))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const student = user?.studentProfile;

  const steps = [
    { label: t('student.submitAgreementStep'), done: !!agreement, icon: 'bi-file-text' },
    { label: t('student.facultyVerification'), done: ['VERIFIED','APPROVED'].includes(agreement?.status) || !!agreement?.payment_id, icon: 'bi-check-circle' },
    { label: t('student.costAssigned'), done: agreement?.status === 'APPROVED' || !!agreement?.payment_id, icon: 'bi-calculator' },
    { label: t('student.paymentStep'), done: !!agreement?.payment_id, icon: 'bi-cash-coin' },
    { label: t('student.gradeReportStep'), done: agreement?.grade_report_status === 'GIVEN', icon: 'bi-mortarboard' },
  ];

  return (
    <Layout title={t('student.dashboard')}>
      {/* Welcome */}
      <div className="form-card mb-4" style={{ background: 'linear-gradient(135deg, #1a3c6e, #2563eb)', color: '#fff', border: 'none' }}>
        <div className="d-flex align-items-center gap-3">
          <div style={{ width: 56, height: 56, background: 'rgba(255,255,255,0.15)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem' }}>
            <i className="bi bi-person-circle"></i>
          </div>
          <div>
            <h5 className="mb-0 fw-bold">{user?.full_name}</h5>
            <div style={{ opacity: 0.8, fontSize: '0.85rem' }}>
              {student?.student_id}
              {student?.department_name ? ` • ${student.department_name}` : ''}
              {student?.faculty ? ` • ${student.faculty}` : ''}
              {student?.year_of_graduation ? ` • ${t('profile.graduationYear')} ${student.year_of_graduation}` : ''}
            </div>
          </div>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="form-card mb-4">
        <h6 className="fw-semibold mb-3">{t('student.yourProgress')}</h6>
        <div className="d-flex align-items-center gap-0 flex-wrap">
          {steps.map((step, i) => (
            <React.Fragment key={i}>
              <div className="text-center" style={{ minWidth: 100 }}>
                <div style={{
                  width: 40, height: 40, borderRadius: '50%', margin: '0 auto 0.4rem',
                  background: step.done ? '#1a3c6e' : '#e2e8f0',
                  color: step.done ? '#fff' : '#a0aec0',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem'
                }}>
                  <i className={`bi ${step.done ? 'bi-check-lg' : step.icon}`}></i>
                </div>
                <div style={{ fontSize: '0.72rem', color: step.done ? '#1a3c6e' : '#a0aec0', fontWeight: step.done ? 600 : 400 }}>
                  {step.label}
                </div>
              </div>
              {i < steps.length - 1 && (
                <div style={{ flex: 1, height: 2, background: steps[i + 1].done ? '#1a3c6e' : '#e2e8f0', minWidth: 20 }}></div>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Status Cards */}
      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="stat-card">
            <div className="d-flex align-items-center gap-3">
              <div className="stat-icon" style={{ background: '#dbeafe' }}>
                <i className="bi bi-file-text text-primary"></i>
              </div>
              <div>
                <div className="stat-label">{t('student.agreementStatus')}</div>
                <div className="mt-1">
                  {loading ? <span className="text-muted small">{t('common.loading')}</span>
                    : agreement ? <StatusBadge status={agreement.status} />
                    : <span className="text-muted small">{t('student.noAgreementYet')}</span>}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="stat-card">
            <div className="d-flex align-items-center gap-3">
              <div className="stat-icon" style={{ background: '#d1fae5' }}>
                <i className="bi bi-cash-stack text-success"></i>
              </div>
              <div>
                <div className="stat-label">{t('student.totalCost')}</div>
                <div className="stat-value" style={{ fontSize: '1.2rem' }}>
                  {agreement?.total_cost && parseFloat(agreement.total_cost) > 0
                    ? `${parseFloat(agreement.total_cost).toLocaleString()} ETB`
                    : '—'}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="stat-card">
            <div className="d-flex align-items-center gap-3">
              <div className="stat-icon" style={{ background: '#ede9fe' }}>
                <i className="bi bi-mortarboard" style={{ color: '#7c3aed' }}></i>
              </div>
              <div>
                <div className="stat-label">{t('student.gradeReportStatus')}</div>
                <div className="mt-1">
                  {agreement?.grade_report_status
                    ? <StatusBadge status={agreement.grade_report_status} />
                    : <span className="text-muted small">{t('common.pendingPayment')}</span>}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Rejection Notice */}
      {agreement?.status === 'REJECTED' && (
        <div className="alert alert-danger d-flex gap-2 align-items-start">
          <i className="bi bi-exclamation-triangle-fill mt-1"></i>
          <div>
            <strong>{t('student.agreementRejected')}</strong>
            <p className="mb-1 mt-1">{agreement.rejection_reason}</p>
            <Link to="/student/agreement" className="btn btn-sm btn-danger">
              <i className="bi bi-arrow-repeat me-1"></i>{t('student.resubmitAgreementBtn')}
            </Link>
          </div>
        </div>
      )}

      {!agreement && !loading && (
        <div className="form-card">
          <h6 className="fw-semibold mb-3">{t('student.getStarted')}</h6>
          <p className="text-muted small mb-3">{t('student.noAgreementYet')}</p>
          <Link to="/student/agreement" className="btn btn-primary">
            <i className="bi bi-file-plus me-2"></i>{t('student.submitAgreementBtn')}
          </Link>
        </div>
      )}
    </Layout>
  );
}

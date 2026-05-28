import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import { paymentAPI } from '../../services/api';
import { toast } from 'react-toastify';
import { useTranslation } from 'react-i18next';

export default function RecordPayment() {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ payment_date: new Date().toISOString().split('T')[0] });
  const [validationError, setValidationError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [allStudents, setAllStudents] = useState([]);

  const fetchUnpaid = () => {
    setLoading(true);
    paymentAPI.getUnpaid({})
      .then(res => setAllStudents(res.data.students))
      .catch(() => toast.error(t('revenue.failedToLoad')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchUnpaid(); }, []); // eslint-disable-line

  const students = allStudents.filter(s => {
    const q = search.toLowerCase();
    return !q || s.full_name?.toLowerCase().includes(q) || s.student_number?.toLowerCase().includes(q);
  });

  const validatePayment = () => {
    if (!selected) return t('common.selectStudent');
    if (!form.payment_date || isNaN(new Date(form.payment_date).getTime())) {
      return t('common.requiredField', { field: t('revenue.paymentDate') });
    }
    return '';
  };

  const handleRecord = async () => {
    const errorMessage = validatePayment();
    if (errorMessage) {
      setValidationError(errorMessage);
      return;
    }
    setValidationError('');
    setSubmitting(true);
    try {
      await paymentAPI.record({
        agreement_id: selected.id,
        payment_date: form.payment_date,
      });
      toast.success(t('revenue.paymentRecorded'));
      setSelected(null);
      setForm({ payment_date: new Date().toISOString().split('T')[0] });
      fetchUnpaid();
    } catch (err) {
      toast.error(err.response?.data?.message || t('revenue.paymentFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout title={t('revenue.recordPayment')}>
      <div className="row g-4">
        <div className="col-lg-7">
          <div className="table-card">
            <div className="table-header">
              <h6>{t('revenue.unpaidStudents')}</h6>
              <input type="text" className="form-control form-control-sm" style={{ width: 220 }}
                placeholder={t('revenue.searchStudent')} value={search}
                onChange={e => setSearch(e.target.value)} />
            </div>
            <div className="table-responsive">
              <table className="table mb-0">
                <thead>
                  <tr>
                    <th>{t('common.student')}</th>
                    <th>{t('common.department')}</th>
                    <th>{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={3} className="text-center py-4"><div className="spinner-border spinner-border-sm text-primary"></div></td></tr>
                  ) : students.length === 0 ? (
                    <tr><td colSpan={3}><div className="empty-state"><i className="bi bi-inbox"></i>{t('revenue.noUnpaidStudents')}</div></td></tr>
                  ) : students.map(s => (
                    <tr key={s.id} className={selected?.id === s.id ? 'table-active' : ''}>
                      <td>
                        <div className="fw-semibold">{s.full_name}</div>
                        <div className="text-muted small">{s.student_number}</div>
                      </td>
                      <td>{s.department}</td>
                      <td>
                        <button className="btn btn-sm btn-success" onClick={() => setSelected(s)}>
                          <i className="bi bi-cash-coin me-1"></i>{t('common.record')}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          {selected && (
            <div className="form-card">
              <h6 className="fw-semibold mb-1">{t('revenue.recordPayment')}</h6>
              {/* Student Info Card */}
              <div className="rounded-3 mb-3 overflow-hidden" style={{ border: '1px solid #e2e8f0' }}>
                {/* Header */}
                <div className="px-3 py-2" style={{ background: 'linear-gradient(135deg, #1a3c6e 0%, #2563eb 100%)' }}>
                  <div className="d-flex align-items-center gap-2">
                    <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <i className="bi bi-person-fill text-white" style={{ fontSize: '1rem' }}></i>
                    </div>
                    <div>
                      <div className="fw-semibold text-white" style={{ fontSize: '0.95rem' }}>{selected.full_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.75)' }}>
                        <i className="bi bi-credit-card me-1"></i>{selected.student_number}
                        <span className="mx-2">·</span>
                        <i className="bi bi-building me-1"></i>{selected.department}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Fee Breakdown */}
                <div className="px-3 py-2" style={{ background: '#f8fafc' }}>
                  {[
                    { label: t('student.educationFee'),  value: selected.education_fee,  icon: 'bi-book',         color: '#3b82f6' },
                    { label: t('student.foodFee'),        value: selected.food_fee,        icon: 'bi-cup-hot',      color: '#f59e0b' },
                    { label: t('student.dormitoryFee'),   value: selected.dormitory_fee,   icon: 'bi-house-door',   color: '#8b5cf6' },
                    { label: t('student.exitExamFee'),    value: selected.exit_exam_fee,   icon: 'bi-pencil-square',color: '#10b981' },
                  ].map(({ label, value, icon, color }) => (
                    <div key={label} className="d-flex justify-content-between align-items-center py-1" style={{ borderBottom: '1px dashed #e2e8f0', fontSize: '0.82rem' }}>
                      <span className="text-muted d-flex align-items-center gap-2">
                        <i className={`bi ${icon}`} style={{ color, fontSize: '0.8rem' }}></i>
                        {label}
                      </span>
                      <span className="fw-semibold" style={{ color: '#374151' }}>{parseFloat(value || 0).toLocaleString()} ETB</span>
                    </div>
                  ))}
                </div>

                {/* Total */}
                <div className="px-3 py-2 d-flex justify-content-between align-items-center" style={{ background: '#eff6ff', borderTop: '2px solid #bfdbfe' }}>
                  <span className="fw-bold" style={{ fontSize: '0.85rem', color: '#1e40af' }}>
                    <i className="bi bi-calculator me-2"></i>{t('revenue.totalAmount')}
                  </span>
                  <span className="fw-bold" style={{ fontSize: '1.1rem', color: '#1d4ed8' }}>
                    {parseFloat(selected.total_cost).toLocaleString()} ETB
                  </span>
                </div>
              </div>

              <div className="alert alert-warning py-2 small mb-3">
                <i className="bi bi-info-circle me-1"></i>
                {t('common.confirm')}
              </div>

              {validationError && (
                <div className="alert alert-danger py-2 px-3 mb-3">
                  {validationError}
                </div>
              )}

              <div className="mb-3">
                <label className="form-label">{t('revenue.paymentDate')}</label>
                <input type="date" className="form-control" value={form.payment_date}
                  onChange={e => setForm({ ...form, payment_date: e.target.value })} />
              </div>

              <div className="d-flex gap-2">
                <button className="btn btn-success flex-grow-1" onClick={handleRecord} disabled={submitting}>
                  {submitting && <span className="spinner-border spinner-border-sm me-1"></span>}
                  <i className="bi bi-check-circle me-1"></i>{t('revenue.recordPaymentBtn')}
                </button>
                <button className="btn btn-outline-secondary" onClick={() => setSelected(null)}>{t('common.cancel')}</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

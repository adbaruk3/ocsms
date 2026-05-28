import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import Layout from '../../components/Layout/Layout';
import StatusBadge from '../../components/Common/StatusBadge';
import { agreementAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';

const emptyCostRows = Array.from({ length: 5 }, (_, i) => ({
  year: `Year ${i + 1}`, edu: '', food: '', lodging: ''
}));
const emptySpecialRows = [
  { year: 'Year 1', edu: '', food: '', lodging: '' },
  { year: 'Year 2', edu: '', food: '', lodging: '' },
];

export default function AgreementForm() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const student = user?.studentProfile;
  const [agreement, setAgreement] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    remarks: '',
    payment_mode: [],
    birth_date: '',
    prev_school: '',
    enrollment_year: '',
  });

  const [costRows, setCostRows] = useState(emptyCostRows);
  const [specialRows, setSpecialRows] = useState(emptySpecialRows);
  const [warnDismissed, setWarnDismissed] = useState(false);
  const [validationErrors, setValidationErrors] = useState([]);
  const [warningFields, setWarningFields] = useState([]);

  useEffect(() => {
    agreementAPI.getMy()
      .then(res => {
        const ag = res.data.agreement;
        setAgreement(ag);
        if (ag) {
          setForm({
            remarks: ag.remarks || '',
            payment_mode: ag.payment_mode ? ag.payment_mode.split(',') : [],
            birth_date: ag.birth_date ? ag.birth_date.split('T')[0] : '',
            prev_school: ag.prev_school || '',
            enrollment_year: ag.enrollment_year || '',
          });
          // Populate cost row 1 if cost was assigned
          if (ag.education_fee) {
            setCostRows(prev => prev.map((r, i) =>
              i === 0 ? { ...r, edu: ag.education_fee, food: ag.food_fee, lodging: ag.dormitory_fee } : r
            ));
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const canEdit = !agreement || agreement.status === 'REJECTED';

  const togglePaymentMode = (value) => {
    if (!canEdit) return;
    setForm(prev => ({
      ...prev,
      payment_mode: prev.payment_mode.includes(value)
        ? prev.payment_mode.filter(m => m !== value)
        : [...prev.payment_mode, value]
    }));
  };

  const updateRow = (rows, setRows, idx, field, value) => {
    setRows(rows.map((r, i) => i === idx ? { ...r, [field]: value } : r));
  };

  const rowTotal = (r) =>
    (parseFloat(r.edu) || 0) + (parseFloat(r.food) || 0) + (parseFloat(r.lodging) || 0);

  const grandTotal = costRows.reduce((sum, r) => sum + rowTotal(r), 0);
  const specialGrandTotal = specialRows.reduce((sum, r) => sum + rowTotal(r), 0);

  const validateAgreement = () => {
    const errors = [];
    const warnings = [];

    if (!form.birth_date) {
      errors.push(t('common.requiredField', { field: t('student.birthDate') }));
    }
    if (!form.enrollment_year.trim()) {
      errors.push(t('common.requiredField', { field: t('student.enrollmentYear') }));
    }
    if (form.payment_mode.length === 0) {
      errors.push(t('common.requiredField', { field: t('student.paymentModeConditions') }));
    }

    const invalidCostRow = costRows.some((row) =>
      ['edu', 'food', 'lodging'].some((field) => {
        const value = row[field];
        return value !== '' && value !== null && value !== undefined && (Number.isNaN(Number(value)) || Number(Number(value)) < 0);
      })
    );
    if (invalidCostRow) {
      errors.push(t('common.invalidNumber'));
    }

    const hasCostData = costRows.some((row) => row.edu || row.food || row.lodging);
    if (!hasCostData) {
      warnings.push(t('student.costBreakdownRequired'));
    }

    return { errors, warnings };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canEdit) return;
    const { errors, warnings } = validateAgreement();
    setValidationErrors(errors);
    setWarningFields(warnings);

    if (errors.length > 0) {
      setWarnDismissed(false);
      toast.error(t('common.validationErrors'));
      return;
    }

    if (warnings.length > 0 && !warnDismissed) {
      setWarnDismissed(true);
      return;
    }

    setWarnDismissed(false);
    setSubmitting(true);
    try {
      await agreementAPI.submit({
        ...form,
        payment_mode: form.payment_mode.join(','),
        cost_rows: JSON.stringify(costRows),
        special_rows: JSON.stringify(specialRows),
      });
      toast.success(t('student.agreementSubmitted'));
      const res = await agreementAPI.getMy();
      setAgreement(res.data.agreement);
    } catch (err) {
      toast.error(err.response?.data?.message || t('student.submissionFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  // Shared cell input style
  const cellInput = {
    width: '100%', border: 'none', background: 'transparent',
    fontSize: '0.85rem', padding: '0.2rem 0.4rem', outline: 'none',
    color: '#111', textAlign: 'right',
    fontFamily: "'Times New Roman', Times, serif",
  };

  if (loading) return (
    <Layout title={t('student.agreementForm')}>
      <div className="text-center py-5"><div className="spinner-border text-primary"></div></div>
    </Layout>
  );

  return (
    <Layout title={t('student.agreementForm')}>
      <div className="agreement-page-bg">
      <div className="row justify-content-center">
        <div className="col-lg-10" style={{ maxWidth: 860 }}>

          {/* Status banner */}
          {agreement && (
            <div className="d-flex align-items-center gap-2 mb-3">
              <span className="text-muted small">{t('student.agreementStatusLabel')}</span>
              <StatusBadge status={agreement.status} />
            </div>
          )}

          {/* Rejection notice */}
          {agreement?.status === 'REJECTED' && (
            <div className="alert alert-danger mb-4">
              <strong><i className="bi bi-exclamation-triangle me-2"></i>{t('student.rejectionReason')}</strong>
              <p className="mb-0 mt-1">{agreement.rejection_reason}</p>
            </div>
          )}

          {canEdit && validationErrors.length > 0 && (
            <div className="alert alert-danger mb-4">
              <strong>{t('common.validationErrors')}</strong>
              <ul className="mb-0 mt-2 ps-3">
                {validationErrors.map((error) => <li key={error}>{error}</li>)}
              </ul>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="agreement-paper">



              {/* University Header */}
              <div className="agreement-header">
                <div className="agreement-header-center">
                  <h4 className="agreement-header-title">{t('common.university')}</h4>
                  <div className="agreement-header-institute">{t('common.institute')}</div>
                  <div className="agreement-header-formtitle">{t('student.costSharingAgreementTitle')}</div>
                </div>
              </div>
              <div className="agreement-header-divider"></div>

              {/* ===== SECTION 1: PERSONAL INFORMATION ===== */}
              <div className="agreement-section">
                <div className="section-title"><span className="section-num">1.</span> {t('student.personalInfo')}</div>
                <div className="row g-3 mt-1">
                  <div className="col-md-4">
                    <label className="field-label">{t('student.firstName')}</label>
                    <input type="text" className="field-input" readOnly
                      value={student?.first_name || student?.full_name?.split(' ')[0] || ''} />
                  </div>
                  <div className="col-md-4">
                    <label className="field-label">{t('student.fatherName')}</label>
                    <input type="text" className="field-input" readOnly
                      value={student?.father_name || student?.full_name?.split(' ')[1] || ''} />
                  </div>
                  <div className="col-md-4">
                    <label className="field-label">{t('student.grandfatherName')}</label>
                    <input type="text" className="field-input" readOnly
                      value={student?.grandfather_name || student?.full_name?.split(' ')[2] || ''} />
                  </div>
                  <div className="col-md-4">
                    <label className="field-label">{t('student.idNumber')}</label>
                    <input type="text" className="field-input" readOnly value={student?.student_id || ''} />
                  </div>
                  <div className="col-md-4">
                    <label className="field-label">{t('common.gender')}</label>
                    <input type="text" className="field-input" readOnly value={student?.gender || ''} />
                  </div>
                  <div className="col-md-4">
                    <label className="field-label">{t('student.birthDate')}</label>
                    <input type="date" className="field-input"
                      value={form.birth_date}
                      onChange={e => setForm({ ...form, birth_date: e.target.value })}
                      disabled={!canEdit}
                      max={new Date().toISOString().split('T')[0]} />
                  </div>
                </div>
              </div>

              {/* ===== SECTION 2: ACADEMIC DETAILS ===== */}
              <div className="agreement-section">
                <div className="section-title"><span className="section-num">2.</span> {t('student.academicDetails')}</div>
                <div className="row g-3 mt-1">
                  <div className="col-md-6">
                    <label className="field-label">{t('student.instituteCollege')}</label>
                    <input type="text" className="field-input" readOnly
                      value={student?.faculty || t('common.institute')} />
                  </div>
                  <div className="col-md-6">
                    <label className="field-label">{t('common.department')}</label>
                    <input type="text" className="field-input" readOnly value={student?.department_name || ''} />
                  </div>
                  <div className="col-md-4">
                    <label className="field-label">{t('student.enrollmentYear')}</label>
                    <input type="text" className="field-input"
                      value={form.enrollment_year}
                      onChange={e => setForm({ ...form, enrollment_year: e.target.value })}
                      disabled={!canEdit} placeholder={t('student.enrollmentYearPlaceholder')} />
                  </div>
                  <div className="col-md-4">
                    <label className="field-label">{t('student.graduationYear')}</label>
                    <input type="text" className="field-input" readOnly
                      value={student?.year_of_graduation || ''} />
                  </div>
                  <div className="col-md-4">
                    <label className="field-label">{t('student.prevSchool')}</label>
                    <input type="text" className="field-input"
                      value={form.prev_school}
                      onChange={e => setForm({ ...form, prev_school: e.target.value })}
                      disabled={!canEdit} placeholder={t('student.schoolNamePlaceholder')} />
                  </div>
                </div>
              </div>

              {/* ===== SECTION 3: PAYMENT MODE ===== */}
              <div className="agreement-section">
                <div className="section-title"><span className="section-num">3.</span> {t('student.paymentModeConditions')}</div>
                <div className="payment-mode-box mt-2">
                  {[
                    { value: 'professional_service', label: t('student.professionalService') },
                    { value: 'cash_deduction', label: t('student.cashDeduction') },
                  ].map(opt => (
                    <label key={opt.value} className="payment-option">
                      <input type="checkbox" value={opt.value}
                        checked={form.payment_mode.includes(opt.value)}
                        onChange={() => togglePaymentMode(opt.value)}
                        disabled={!canEdit}
                        style={{ accentColor: '#1a3c6e', width: 15, height: 15 }} />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* ===== SECTION 4: COST BREAKDOWN ===== */}
              <div className="agreement-section">
                <div className="section-title"><span className="section-num">4.</span> {t('student.costBreakdown')} (EDUCATIONAL, FOOD, &amp; DORMITARY)</div>
                <div className="table-responsive mt-2">
                  <table className="cost-table">
                    <thead>
                      <tr>
                        <th>{t('common.academicYear')}</th>
                        <th>{t('student.educationETB')}</th>
                        <th>{t('student.foodETB')}</th>
                        <th>{t('student.lodgingETB')}</th>
                        <th>{t('common.annualTotal')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {costRows.map((row, i) => {
                        const total = rowTotal(row);
                        return (
                          <tr key={i}>
                            <td>{row.year}</td>
                            <td>
                              <input style={cellInput} type="number" min="0" step="0.01"
                                value={row.edu} disabled={!canEdit} placeholder="0.00"
                                onChange={e => updateRow(costRows, setCostRows, i, 'edu', e.target.value)} />
                            </td>
                            <td>
                              <input style={cellInput} type="number" min="0" step="0.01"
                                value={row.food} disabled={!canEdit} placeholder="0.00"
                                onChange={e => updateRow(costRows, setCostRows, i, 'food', e.target.value)} />
                            </td>
                            <td>
                              <input style={cellInput} type="number" min="0" step="0.01"
                                value={row.lodging} disabled={!canEdit} placeholder="0.00"
                                onChange={e => updateRow(costRows, setCostRows, i, 'lodging', e.target.value)} />
                            </td>
                            <td style={{ textAlign: 'right', fontWeight: total > 0 ? 600 : 400 }}>
                              {total > 0 ? total.toLocaleString() : ''}
                            </td>
                          </tr>
                        );
                      })}
                      {(() => {
                        const totalEdu = costRows.reduce((s, r) => s + (parseFloat(r.edu) || 0), 0);
                        const totalFood = costRows.reduce((s, r) => s + (parseFloat(r.food) || 0), 0);
                        const totalLodging = costRows.reduce((s, r) => s + (parseFloat(r.lodging) || 0), 0);
                        if (totalEdu === 0 && totalFood === 0 && totalLodging === 0) return null;
                        return (
                          <tr style={{ background: '#eef2f9', fontWeight: 600 }}>
                            <td style={{ fontSize: '0.75rem', color: '#1a3c6e' }}>{t('common.columnTotal')}</td>
                            <td style={{ textAlign: 'right', color: '#1a3c6e' }}>{totalEdu > 0 ? totalEdu.toLocaleString() : ''}</td>
                            <td style={{ textAlign: 'right', color: '#1a3c6e' }}>{totalFood > 0 ? totalFood.toLocaleString() : ''}</td>
                            <td style={{ textAlign: 'right', color: '#1a3c6e' }}>{totalLodging > 0 ? totalLodging.toLocaleString() : ''}</td>
                            <td></td>
                          </tr>
                        );
                      })()}
                      <tr className="grand-total-row">
                        <td colSpan={4} style={{ textAlign: 'right' }}>{t('common.grandTotal')}</td>
                        <td style={{ textAlign: 'right' }}>{grandTotal > 0 ? grandTotal.toLocaleString() : ''}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* ===== SECTION 5: SPECIAL CASE ===== */}
              <div className="agreement-section">
                <div className="section-title"><span className="section-num">5.</span> {t('student.specialCase')}</div>
                <div className="table-responsive mt-2">
                  <table className="cost-table">
                    <thead>
                      <tr>
                        <th>{t('common.academicYear')}</th>
                        <th>{t('student.educationETB')}</th>
                        <th>{t('student.foodETB')}</th>
                        <th>{t('student.lodgingETB')}</th>
                        <th>{t('common.annualTotal')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {specialRows.map((row, i) => {
                        const total = rowTotal(row);
                        return (
                          <tr key={i}>
                            <td>{row.year}</td>
                            <td>
                              <input style={cellInput} type="number" min="0" step="0.01"
                                value={row.edu} disabled={!canEdit} placeholder="0.00"
                                onChange={e => updateRow(specialRows, setSpecialRows, i, 'edu', e.target.value)} />
                            </td>
                            <td>
                              <input style={cellInput} type="number" min="0" step="0.01"
                                value={row.food} disabled={!canEdit} placeholder="0.00"
                                onChange={e => updateRow(specialRows, setSpecialRows, i, 'food', e.target.value)} />
                            </td>
                            <td>
                              <input style={cellInput} type="number" min="0" step="0.01"
                                value={row.lodging} disabled={!canEdit} placeholder="0.00"
                                onChange={e => updateRow(specialRows, setSpecialRows, i, 'lodging', e.target.value)} />
                            </td>
                            <td style={{ textAlign: 'right', fontWeight: total > 0 ? 600 : 400 }}>
                              {total > 0 ? total.toLocaleString() : ''}
                            </td>
                          </tr>
                        );
                      })}
                      {(() => {
                        const totalEdu = specialRows.reduce((s, r) => s + (parseFloat(r.edu) || 0), 0);
                        const totalFood = specialRows.reduce((s, r) => s + (parseFloat(r.food) || 0), 0);
                        const totalLodging = specialRows.reduce((s, r) => s + (parseFloat(r.lodging) || 0), 0);
                        if (totalEdu === 0 && totalFood === 0 && totalLodging === 0) return null;
                        return (
                          <tr style={{ background: '#eef2f9', fontWeight: 600 }}>
                            <td style={{ fontSize: '0.75rem', color: '#1a3c6e' }}>{t('common.columnTotal')}</td>
                            <td style={{ textAlign: 'right', color: '#1a3c6e' }}>{totalEdu > 0 ? totalEdu.toLocaleString() : ''}</td>
                            <td style={{ textAlign: 'right', color: '#1a3c6e' }}>{totalFood > 0 ? totalFood.toLocaleString() : ''}</td>
                            <td style={{ textAlign: 'right', color: '#1a3c6e' }}>{totalLodging > 0 ? totalLodging.toLocaleString() : ''}</td>
                            <td></td>
                          </tr>
                        );
                      })()}
                      <tr className="grand-total-row">
                        <td colSpan={4} style={{ textAlign: 'right' }}>{t('common.grandTotal')}</td>
                        <td style={{ textAlign: 'right' }}>{specialGrandTotal > 0 ? specialGrandTotal.toLocaleString() : ''}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* ===== DECLARATION ===== */}
              <div className="declaration-box mt-4">
                <p className="mb-0" style={{ fontSize: '0.82rem', fontStyle: 'italic', color: '#444' }}>
                  {t('student.declarationText')}
                </p>
              </div>

              {/* ===== SUBMIT / STATUS ===== */}
              <div className="mt-4 d-flex flex-column align-items-end gap-2">
                {canEdit && warningFields.length > 0 && warnDismissed && (
                  <div className="alert alert-warning py-2 px-3 mb-0 w-100 d-flex align-items-start gap-2">
                    <i className="bi bi-exclamation-triangle-fill text-warning mt-1"></i>
                    <div className="flex-grow-1">
                      <strong>{t('student.unfilledWarningTitle')}</strong>
                      <ul className="mb-1 mt-1 ps-3" style={{ fontSize: '0.82rem' }}>
                        {warningFields.map((field) => <li key={field}>{field}</li>)}
                      </ul>
                      <span style={{ fontSize: '0.8rem' }}>{t('student.unfilledWarningMsg')}</span>
                    </div>
                    <button type="button" className="btn-close btn-sm" onClick={() => setWarnDismissed(false)}></button>
                  </div>
                )}
                {canEdit ? (
                  <button type="submit" className="btn btn-primary px-5" disabled={submitting}>
                    {submitting
                      ? <><span className="spinner-border spinner-border-sm me-2"></span>{t('common.submitting')}</>
                      : warnDismissed
                        ? <><i className="bi bi-send-check me-2"></i>{t('student.submitAnyway')}</>
                        : <><i className="bi bi-send me-2"></i>{agreement?.status === 'REJECTED' ? t('student.resubmitAgreementBtn') : t('student.submitAgreementBtn')}</>
                    }
                  </button>
                ) : (
                  <div className="alert alert-info mb-0 py-2 px-3">
                    <i className="bi bi-info-circle me-2"></i>
                    {t('student.agreementIs')} <strong>{t(`status.${agreement?.status}`)}</strong>.
                    {agreement?.status === 'PENDING' && ` ${t('student.awaitingFacultyReview')}`}
                    {agreement?.status === 'VERIFIED' && ` ${t('student.costBeingAssigned')}`}
                    {agreement?.status === 'APPROVED' && ` ${t('student.visitRevenueOffice')}`}
                  </div>
                )}
              </div>

            </div>
          </form>
        </div>
      </div>
      </div>
    </Layout>
  );
}

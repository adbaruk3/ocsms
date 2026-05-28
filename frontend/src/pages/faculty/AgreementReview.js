import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import StatusBadge from '../../components/Common/StatusBadge';
import Pagination from '../../components/Common/Pagination';
import { agreementAPI } from '../../services/api';
import { toast } from 'react-toastify';
import { useTranslation } from 'react-i18next';

export default function AgreementReview() {
  const { t } = useTranslation();

  const [agreements, setAgreements] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [departments, setDepartments] = useState([]);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [action, setAction] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [processing, setProcessing] = useState(false);
  const [counts, setCounts] = useState({ pending: 0, verified: 0, rejected: 0 });

  const fetchAgreements = () => {
    setLoading(true);
    Promise.all([
      agreementAPI.getAll({ status: 'PENDING', department: filterDept || undefined, search, page, limit: 15 }),
      agreementAPI.getAll({ status: 'PENDING', limit: 1000 }),
    ]).then(([main, allPending]) => {
      setAgreements(main.data.agreements);
      setPagination(main.data.pagination);
      const uniqueDepartments = [...new Set((allPending.data.agreements || []).map(a => a.department).filter(Boolean))].sort();
      setDepartments(uniqueDepartments);
      setCounts({
        pending: main.data.pagination.total,
        departments: uniqueDepartments.length,
      });
    }).catch(() => toast.error(t('common.failedToLoad')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchAgreements(); }, [filterDept, search, page]); // eslint-disable-line

  const handleVerify = async () => {
    if (!selected) return;
    if (action === 'REJECTED' && !rejectionReason.trim()) {
      toast.error(t('faculty.provideRejectionReason'));
      return;
    }
    setProcessing(true);
    try {
      await agreementAPI.verify(selected.id, { action, rejection_reason: rejectionReason });
      toast.success(`Agreement ${action.toLowerCase()} successfully.`);
      setSelected(null);
      setAction('');
      setRejectionReason('');
      fetchAgreements();
    } catch (err) {
      toast.error(err.response?.data?.message || t('faculty.actionFailed'));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Layout title={t('faculty.agreementReview')}>

      {/* Stat Cards */}
      <div className="row g-3 mb-4">
        {[
          { label: t('faculty.pendingReview'), value: counts.pending, icon: 'bi-hourglass-split', color: '#fef3c7', iconColor: '#d97706' },
          { label: t('faculty.departments'), value: counts.departments, icon: 'bi-building', color: '#dbeafe', iconColor: '#1e40af' },
        ].map(card => (
          <div className="col-md-6" key={card.label}>
            <div className="stat-card" style={{ background: '#fff' }}>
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

      <div className="table-card">
        <div className="table-header">
          <h6>{t('faculty.pendingAgreements')}</h6>
          <div className="d-flex gap-2 flex-wrap">
            <input type="text" className="form-control form-control-sm" style={{ width: 200 }}
              placeholder={t('faculty.searchNameId')} value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }} />
            <select className="form-select form-select-sm" style={{ width: 180 }}
              value={filterDept} onChange={e => { setFilterDept(e.target.value); setPage(1); }}>
              <option value="">{t('common.allDepartments')}</option>
              {departments.map(dept => <option key={dept} value={dept}>{dept}</option>)}
            </select>
          </div>
        </div>

        <div className="table-responsive">
          <table className="table mb-0">
            <thead>
              <tr>
                <th>{t('faculty.student')}</th><th>{t('common.department')}</th>
                <th>{t('faculty.submitted')}</th><th>{t('common.status')}</th><th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="text-center py-4"><div className="spinner-border spinner-border-sm text-primary"></div></td></tr>
              ) : agreements.length === 0 ? (
                <tr><td colSpan={5}><div className="empty-state"><i className="bi bi-inbox"></i>{t('faculty.noAgreementsFound')}</div></td></tr>
              ) : agreements.map(ag => (
                <tr key={ag.id}>
                  <td>
                    <div className="fw-semibold">{ag.full_name}</div>
                    <div className="text-muted small">{ag.student_number}</div>
                  </td>
                  <td>{ag.department}</td>
                  <td>{ag.submitted_at ? new Date(ag.submitted_at).toLocaleDateString() : '—'}</td>
                  <td><StatusBadge status={ag.status} /></td>
                  <td>
                    <button className="btn btn-sm btn-outline-primary"
                      onClick={() => { setSelected(ag); setAction(''); setRejectionReason(''); }}
                      data-bs-toggle="modal" data-bs-target="#reviewModal">
                      <i className="bi bi-eye me-1"></i>{t('faculty.review')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>

      {/* Review Modal */}
      <div className="modal fade" id="reviewModal" tabIndex="-1">
        <div className="modal-dialog modal-xl">
          <div className="modal-content">
            <div className="modal-header">
              <h6 className="modal-title fw-semibold">
                <i className="bi bi-file-earmark-text me-2 text-primary"></i>
                {t('faculty.agreementOf')} {selected?.full_name}
              </h6>
              <button type="button" className="btn-close" data-bs-dismiss="modal"></button>
            </div>
            {selected && (
              <div className="modal-body" style={{ background: '#e8e8e8', padding: '1.5rem' }}>

                <div className="agreement-paper">
                  {/* Header */}
                  <div className="agreement-header">
                    <div className="agreement-header-center">
                      <h4 className="agreement-header-title">BAHIR DAR UNIVERSITY</h4>
                      <div className="agreement-header-institute">Bahir Dar Institute of Technology (BiT)</div>
                      <div className="agreement-header-formtitle">Cost-Sharing Agreement Form for Regular Students (5-Year Program)</div>
                    </div>
                  </div>
                  <div className="agreement-header-divider"></div>

                  {/* Section 1 */}
                  <div className="agreement-section">
                    <div className="section-title"><span className="section-num">1.</span> PERSONAL INFORMATION</div>
                    <div className="row g-3 mt-1">
                      {[
                        ['First Name',          selected.full_name?.split(' ')[0] || '—'],
                        ["Father's Name",        selected.full_name?.split(' ')[1] || '—'],
                        ["Grandfather's Name",   selected.full_name?.split(' ')[2] || '—'],
                        ['ID Number',            selected.student_number],
                        ['Gender',               selected.gender || '—'],
                        ['Birth Date',           selected.birth_date ? new Date(selected.birth_date).toLocaleDateString() : '—'],
                      ].map(([label, value]) => (
                        <div className="col-md-4" key={label}>
                          <label className="field-label">{label}</label>
                          <div className="field-input" style={{ borderBottomStyle: 'dotted', color: '#222' }}>{value}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Section 2 */}
                  <div className="agreement-section">
                    <div className="section-title"><span className="section-num">2.</span> ACADEMIC DETAILS</div>
                    <div className="row g-3 mt-1">
                      {[
                        ['Institute / College',                selected.faculty || 'Bahir Dar Institute of Technology'],
                        ['Department',                         selected.department],
                        ['Enrollment Year',                    selected.enrollment_year || '—'],
                        ['Graduation Year',                    selected.year_of_graduation || '—'],
                        ['Previous High School / Prep School', selected.prev_school || '—'],
                      ].map(([label, value]) => (
                        <div className="col-md-4" key={label}>
                          <label className="field-label">{label}</label>
                          <div className="field-input" style={{ borderBottomStyle: 'dotted', color: '#222' }}>{value}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Section 3 */}
                  <div className="agreement-section">
                    <div className="section-title"><span className="section-num">3.</span> PAYMENT MODE &amp; CONDITIONS</div>
                    <div className="payment-mode-box mt-2">
                      {[
                        { value: 'professional_service', label: 'By providing professional service' },
                        { value: 'cash_deduction',       label: 'By cash deduction after graduation' },
                      ].map(opt => (
                        <label key={opt.value} className="payment-option">
                          <input type="checkbox" readOnly
                            checked={!!selected.payment_mode?.split(',').includes(opt.value)}
                            style={{ accentColor: '#1a3c6e', width: 14, height: 14 }} />
                          <span>{opt.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Section 4: Cost Breakdown */}
                  <div className="agreement-section">
                    <div className="section-title"><span className="section-num">4.</span> COST BREAKDOWN (EDUCATIONAL, FOOD, &amp; DORMITARY)</div>
                    <div className="table-responsive mt-2">
                      <table className="cost-table" style={{ fontSize: '0.82rem', fontFamily: 'Inter, sans-serif' }}>
                        <thead>
                          <tr>
                            <th style={{ width: '18%' }}>Academic Year</th>
                            <th style={{ width: '22%', textAlign: 'right' }}>Education (ETB)</th>
                            <th style={{ width: '20%', textAlign: 'right' }}>Food (ETB)</th>
                            <th style={{ width: '20%', textAlign: 'right' }}>Dormitary (ETB)</th>
                            <th style={{ width: '20%', textAlign: 'right' }}>Annual Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(() => {
                            let rows = [];
                            try { rows = JSON.parse(selected.cost_rows || '[]'); } catch {}
                            if (!rows.length) rows = Array.from({ length: 5 }, (_, i) => ({ year: `Year ${i+1}`, edu: '', food: '', lodging: '' }));
                            const grandTotal = rows.reduce((s, r) => s + (parseFloat(r.edu)||0) + (parseFloat(r.food)||0) + (parseFloat(r.lodging)||0), 0);
                            return <>
                              {rows.map((r, i) => {
                                const t = (parseFloat(r.edu)||0)+(parseFloat(r.food)||0)+(parseFloat(r.lodging)||0);
                                return (
                                  <tr key={i}>
                                    <td>{r.year}</td>
                                    <td style={{ textAlign: 'right' }}>{r.edu ? parseFloat(r.edu).toLocaleString() : ''}</td>
                                    <td style={{ textAlign: 'right' }}>{r.food ? parseFloat(r.food).toLocaleString() : ''}</td>
                                    <td style={{ textAlign: 'right' }}>{r.lodging ? parseFloat(r.lodging).toLocaleString() : ''}</td>
                                    <td style={{ textAlign: 'right', fontWeight: t > 0 ? 600 : 400 }}>{t > 0 ? t.toLocaleString() : ''}</td>
                                  </tr>
                                );
                              })}
                              {(() => {
                                const te = rows.reduce((s,r)=>s+(parseFloat(r.edu)||0),0);
                                const tf = rows.reduce((s,r)=>s+(parseFloat(r.food)||0),0);
                                const tl = rows.reduce((s,r)=>s+(parseFloat(r.lodging)||0),0);
                                if (!te && !tf && !tl) return null;
                                return (
                                  <tr style={{ background: '#eef2f9', fontWeight: 600 }}>
                                    <td style={{ fontSize: '0.75rem', color: '#1a3c6e' }}>Column Total</td>
                                    <td style={{ textAlign: 'right', color: '#1a3c6e' }}>{te > 0 ? te.toLocaleString() : ''}</td>
                                    <td style={{ textAlign: 'right', color: '#1a3c6e' }}>{tf > 0 ? tf.toLocaleString() : ''}</td>
                                    <td style={{ textAlign: 'right', color: '#1a3c6e' }}>{tl > 0 ? tl.toLocaleString() : ''}</td>
                                    <td></td>
                                  </tr>
                                );
                              })()}
                              <tr className="grand-total-row">
                                <td colSpan={4} style={{ textAlign: 'right' }}>Grand Total</td>
                                <td style={{ textAlign: 'right' }}>{grandTotal > 0 ? grandTotal.toLocaleString() : ''}</td>
                              </tr>
                            </>;
                          })()}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Section 5: Special Case */}
                  <div className="agreement-section">
                    <div className="section-title"><span className="section-num">5.</span> FOR SPECIAL CASE</div>
                    <div className="table-responsive mt-2">
                      <table className="cost-table" style={{ fontSize: '0.82rem', fontFamily: 'Inter, sans-serif' }}>
                        <thead>
                          <tr>
                            <th style={{ width: '18%' }}>Academic Year</th>
                            <th style={{ width: '22%', textAlign: 'right' }}>Education (ETB)</th>
                            <th style={{ width: '20%', textAlign: 'right' }}>Food (ETB)</th>
                            <th style={{ width: '20%', textAlign: 'right' }}>Dormitary (ETB)</th>
                            <th style={{ width: '20%', textAlign: 'right' }}>Annual Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(() => {
                            let rows = [];
                            try { rows = JSON.parse(selected.special_rows || '[]'); } catch {}
                            if (!rows.length) rows = [{ year: 'Year 1', edu: '', food: '', lodging: '' }, { year: 'Year 2', edu: '', food: '', lodging: '' }];
                            const grandTotal = rows.reduce((s, r) => s + (parseFloat(r.edu)||0) + (parseFloat(r.food)||0) + (parseFloat(r.lodging)||0), 0);
                            return <>
                              {rows.map((r, i) => {
                                const t = (parseFloat(r.edu)||0)+(parseFloat(r.food)||0)+(parseFloat(r.lodging)||0);
                                return (
                                  <tr key={i}>
                                    <td>{r.year}</td>
                                    <td style={{ textAlign: 'right' }}>{r.edu ? parseFloat(r.edu).toLocaleString() : ''}</td>
                                    <td style={{ textAlign: 'right' }}>{r.food ? parseFloat(r.food).toLocaleString() : ''}</td>
                                    <td style={{ textAlign: 'right' }}>{r.lodging ? parseFloat(r.lodging).toLocaleString() : ''}</td>
                                    <td style={{ textAlign: 'right', fontWeight: t > 0 ? 600 : 400 }}>{t > 0 ? t.toLocaleString() : ''}</td>
                                  </tr>
                                );
                              })}
                              {(() => {
                                const te = rows.reduce((s,r)=>s+(parseFloat(r.edu)||0),0);
                                const tf = rows.reduce((s,r)=>s+(parseFloat(r.food)||0),0);
                                const tl = rows.reduce((s,r)=>s+(parseFloat(r.lodging)||0),0);
                                if (!te && !tf && !tl) return null;
                                return (
                                  <tr style={{ background: '#eef2f9', fontWeight: 600 }}>
                                    <td style={{ fontSize: '0.75rem', color: '#1a3c6e' }}>Column Total</td>
                                    <td style={{ textAlign: 'right', color: '#1a3c6e' }}>{te > 0 ? te.toLocaleString() : ''}</td>
                                    <td style={{ textAlign: 'right', color: '#1a3c6e' }}>{tf > 0 ? tf.toLocaleString() : ''}</td>
                                    <td style={{ textAlign: 'right', color: '#1a3c6e' }}>{tl > 0 ? tl.toLocaleString() : ''}</td>
                                    <td></td>
                                  </tr>
                                );
                              })()}
                              <tr className="grand-total-row">
                                <td colSpan={4} style={{ textAlign: 'right' }}>Grand Total</td>
                                <td style={{ textAlign: 'right' }}>{grandTotal > 0 ? grandTotal.toLocaleString() : ''}</td>
                              </tr>
                            </>;
                          })()}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Declaration */}
                  <div className="declaration-box mt-3">
                    <p className="mb-0" style={{ fontSize: '0.82rem', fontStyle: 'italic', color: '#444' }}>
                      I, the undersigned student, hereby agree to abide by the Council of Ministers Regulation No. 91/1995.
                      I confirm my commitment to settle the total cost sharing expenses incurred during my stay at
                      Bahir Dar University through the agreed payment method after graduation.
                    </p>
                  </div>

                  <div className="mt-3 text-end">
                    <small className="text-muted">Submitted: <strong>{selected.submitted_at ? new Date(selected.submitted_at).toLocaleString() : '—'}</strong></small>
                  </div>
                </div>

                {/* Take Action */}
                {selected.status === 'PENDING' && (
                  <div className="form-card mt-3">
                    <h6 className="fw-semibold mb-3">{t('faculty.takeAction')}</h6>
                    <div className="d-flex gap-2 mb-3">
                      <button className={`btn btn-sm ${action === 'VERIFIED' ? 'btn-success' : 'btn-outline-success'}`}
                        onClick={() => setAction('VERIFIED')}>
                        <i className="bi bi-check-circle me-1"></i>{t('common.verify')}
                      </button>
                      <button className={`btn btn-sm ${action === 'REJECTED' ? 'btn-danger' : 'btn-outline-danger'}`}
                        onClick={() => setAction('REJECTED')}>
                        <i className="bi bi-x-circle me-1"></i>{t('common.reject')}
                      </button>
                    </div>
                    {action === 'REJECTED' && (
                      <div>
                        <label className="form-label">{t('faculty.rejectionReasonRequired')}</label>
                        <textarea className="form-control" rows={3} value={rejectionReason}
                          onChange={e => setRejectionReason(e.target.value)}
                          placeholder={t('faculty.rejectionReasonPlaceholder')} />
                      </div>
                    )}
                  </div>
                )}

                {selected.status === 'REJECTED' && (
                  <div className="alert alert-danger mt-3 mb-0">
                    <strong>{t('faculty.rejectionReasonLabel')}:</strong> {selected.rejection_reason}
                  </div>
                )}
              </div>
            )}
            <div className="modal-footer">
              <button className="btn btn-secondary btn-sm" data-bs-dismiss="modal">{t('common.close')}</button>
              {selected?.status === 'PENDING' && action && (
                <button className={`btn btn-sm ${action === 'VERIFIED' ? 'btn-success' : 'btn-danger'}`}
                  onClick={handleVerify} disabled={processing}
                  data-bs-dismiss={!processing ? 'modal' : undefined}>
                  {processing && <span className="spinner-border spinner-border-sm me-1"></span>}
                  {action === 'VERIFIED' ? t('faculty.confirmVerification') : t('faculty.confirmRejection')}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

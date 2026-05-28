import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import { agreementAPI } from '../../services/api';
import { toast } from 'react-toastify';
import { useTranslation } from 'react-i18next';

export default function VerifiedAgreements() {
  const { t } = useTranslation();
  const [agreements, setAgreements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [departments, setDepartments] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    fetchVerifiedAgreements();
  }, []);

  const fetchVerifiedAgreements = () => {
    setLoading(true);
    Promise.all([
      agreementAPI.getAll({ status: 'VERIFIED', limit: 1000 }),
      agreementAPI.getAll({ status: 'APPROVED', limit: 1000 }),
    ])
      .then(([verifiedRes, approvedRes]) => {
        const all = [
          ...(verifiedRes.data.agreements || []),
          ...(approvedRes.data.agreements || []),
        ];
        setAgreements(all);
        const depts = [...new Set(all.map(a => a.department).filter(Boolean))];
        setDepartments(depts.sort());
      })
      .catch(() => toast.error(t('common.failedToLoad')))
      .finally(() => setLoading(false));
  };

  const filtered = agreements.filter(agreement => {
    const q = search.toLowerCase();
    const matchSearch = !q || 
      agreement.full_name?.toLowerCase().includes(q) || 
      agreement.student_number?.toLowerCase().includes(q);
    const matchDept = !filterDept || agreement.department === filterDept;
    return matchSearch && matchDept;
  });

  return (
    <Layout title={t('faculty.verifiedAgreements')}>
      
      {/* Stats Card */}
      <div className="row g-3 mb-4">
        <div className="col-md-6">
          <div className="stat-card">
            <div className="d-flex align-items-center gap-3">
              <div className="stat-icon" style={{ background: '#d1fae5' }}>
                <i className="bi bi-check-circle" style={{ color: '#059669' }}></i>
              </div>
              <div>
                <div className="stat-label">{t('faculty.totalVerifiedAgreements')}</div>
                <div className="stat-value">{loading ? '...' : agreements.length}</div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="stat-card">
            <div className="d-flex align-items-center gap-3">
              <div className="stat-icon" style={{ background: '#dbeafe' }}>
                <i className="bi bi-building" style={{ color: '#1e40af' }}></i>
              </div>
              <div>
                <div className="stat-label">{t('faculty.departments')}</div>
                <div className="stat-value">{departments.length}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className="table-card">
        <div className="table-header">
          <h6>{t('faculty.verifiedAgreements')}</h6>
          <div className="d-flex gap-2 align-items-center flex-wrap">
            <input 
              type="text" 
              className="form-control form-control-sm" 
              style={{ width: 200 }}
              placeholder={t('faculty.searchNameId')} 
              value={search}
              onChange={e => setSearch(e.target.value)} 
            />
            <select 
              className="form-select form-select-sm" 
              style={{ width: 180 }}
              value={filterDept} 
              onChange={e => setFilterDept(e.target.value)}
            >
              <option value="">{t('common.allDepartments')}</option>
              {departments.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            {(search || filterDept) && (
              <button 
                className="btn btn-sm btn-outline-secondary" 
                onClick={() => { setSearch(''); setFilterDept(''); }}
              >
                <i className="bi bi-x-circle me-1"></i>{t('common.clear')}
              </button>
            )}

          </div>
        </div>
        
        <div className="table-responsive">
          <table className="table mb-0">
            <thead>
              <tr>
                <th>{t('faculty.student')}</th>
                <th>{t('common.department')}</th>
                <th>{t('faculty.submittedLabel')}</th>
                <th>{t('faculty.verifiedDate')}</th>
                <th>{t('common.status')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-4">
                    <div className="spinner-border spinner-border-sm text-primary"></div>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty-state">
                      <i className="bi bi-inbox"></i>
                      {search || filterDept ? t('faculty.noMatchingAgreements') : t('faculty.noVerifiedAgreements')}
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map(agreement => (
                  <tr key={agreement.id}>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <div className="d-flex align-items-center justify-content-center" 
                          style={{ 
                            width: 32, 
                            height: 32, 
                            borderRadius: '50%', 
                            background: '#d1fae5',
                            color: '#059669',
                            fontSize: '0.85rem',
                            fontWeight: 600
                          }}
                        >
                          <i className="bi bi-check-circle-fill"></i>
                        </div>
                        <div>
                          <div className="fw-semibold">{agreement.full_name}</div>
                          <div className="text-muted small">{agreement.student_number}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge bg-light text-dark border">
                        <i className="bi bi-building me-1"></i>
                        {agreement.department}
                      </span>
                    </td>
                    <td>
                      <small className="text-muted">
                        {agreement.submitted_at ? new Date(agreement.submitted_at).toLocaleDateString() : '—'}
                      </small>
                    </td>
                    <td>
                      <small className="text-success fw-semibold">
                        <i className="bi bi-calendar-check me-1"></i>
                        {agreement.verified_at ? new Date(agreement.verified_at).toLocaleDateString() : '—'}
                      </small>
                    </td>
                    <td>
                      {agreement.status === 'VERIFIED'
                        ? <span className="status-badge badge-pending"><i className="bi bi-hourglass-split me-1"></i>{t('faculty.awaitingCost')}</span>
                        : <span className="status-badge badge-cost-assigned"><i className="bi bi-check-circle me-1"></i>{t('common.approved')}</span>
                      }
                    </td>
                    <td>
                      <button 
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => setSelected(agreement)}
                        data-bs-toggle="modal" 
                        data-bs-target="#viewModal"
                      >
                        <i className="bi bi-eye me-1"></i>{t('common.view')}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Modal */}
      <div className="modal fade" id="viewModal" tabIndex="-1">
        <div className="modal-dialog modal-xl">
          <div className="modal-content">
            <div className="modal-header">
              <h6 className="modal-title fw-semibold">
                <i className="bi bi-file-earmark-check me-2 text-success"></i>
                {t('faculty.verifiedAgreementOf')} {selected?.full_name}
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
                        ['First Name', selected.full_name?.split(' ')[0] || '—'],
                        ["Father's Name", selected.full_name?.split(' ')[1] || '—'],
                        ["Grandfather's Name", selected.full_name?.split(' ')[2] || '—'],
                        ['ID Number', selected.student_number],
                        ['Gender', selected.gender || '—'],
                        ['Birth Date', selected.birth_date ? new Date(selected.birth_date).toLocaleDateString() : '—'],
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
                        ['Institute / College', selected.faculty || 'Bahir Dar Institute of Technology'],
                        ['Department', selected.department],
                        ['Enrollment Year', selected.enrollment_year || '—'],
                        ['Graduation Year', selected.year_of_graduation || '—'],
                        ['Previous School', selected.prev_school || '—'],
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
                        { value: 'cash_deduction', label: 'By cash deduction after graduation' },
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

                  {/* Declaration */}
                  <div className="declaration-box mt-3">
                    <p className="mb-0" style={{ fontSize: '0.82rem', fontStyle: 'italic', color: '#444' }}>
                      I, the undersigned student, hereby agree to abide by the Council of Ministers Regulation No. 91/1995.
                      I confirm my commitment to settle the total cost sharing expenses incurred during my stay at
                      Bahir Dar University through the agreed payment method after graduation.
                    </p>
                  </div>

                  <div className="mt-3 d-flex justify-content-between align-items-center">
                    <div className="alert alert-success mb-0 py-2 px-3">
                      <i className="bi bi-check-circle-fill me-2"></i>
                      <strong>Verified</strong> on {selected.verified_at ? new Date(selected.verified_at).toLocaleDateString() : '—'}
                    </div>
                    <small className="text-muted">Submitted: {selected.submitted_at ? new Date(selected.submitted_at).toLocaleDateString() : '—'}</small>
                  </div>
                </div>
              </div>
            )}
            <div className="modal-footer">
              <button className="btn btn-secondary btn-sm" data-bs-dismiss="modal">Close</button>
            </div>
          </div>
        </div>
      </div>

    </Layout>
  );
}

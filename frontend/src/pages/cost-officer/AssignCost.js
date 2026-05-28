import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout/Layout';
import { costAPI, agreementAPI, reportAPI } from '../../services/api';
import { toast } from 'react-toastify';
import { useTranslation } from 'react-i18next';

export default function AssignCost() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const tableRef = useRef(null);
  const [step, setStep] = useState('list');
  const [agreements, setAgreements] = useState([]);
  const [loadingAg, setLoadingAg] = useState(true);
  const [assignedCount, setAssignedCount] = useState(0);
  const [selected, setSelected] = useState(null);
  const [fullAgreement, setFullAgreement] = useState(null);
  const [loadingFull, setLoadingFull] = useState(false);
  const [form, setForm] = useState({ education_fee: '', food_fee: '', dormitory_fee: '', exit_exam_fee: '500' });
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [departments, setDepartments] = useState([]);

  useEffect(() => {
    costAPI.getDepartments().then(res => setDepartments(res.data.departments)).catch(() => {});
  }, []);

  const fetchAgreements = () => {
    setLoadingAg(true);
    Promise.all([
      costAPI.getVerifiedAgreements(),
      reportAPI.getSummary({}),
    ]).then(([agRes, sumRes]) => {
      setAgreements(agRes.data.agreements);
      setAssignedCount(sumRes.data.summary?.agreements?.cost_assigned || 0);
    }).catch(() => toast.error(t('costOfficer.failedToLoadData')))
      .finally(() => setLoadingAg(false));
  };
  useEffect(() => { fetchAgreements(); }, []);


  const handleSelect = (ag) => {
    setSelected(ag);
    setLoadingFull(true);
    setStep('view');
    setForm({
      education_fee: ag.dept_edu_fee != null ? String(ag.dept_edu_fee) : '',
      food_fee: ag.dept_food_fee != null ? String(ag.dept_food_fee) : '',
      dormitory_fee: ag.dept_dorm_fee != null ? String(ag.dept_dorm_fee) : '',
      exit_exam_fee: ag.dept_exit_fee != null ? String(ag.dept_exit_fee) : '500',
    });
    agreementAPI.getById(ag.id)
      .then(res => {
        const agreement = res.data.agreement;
        setFullAgreement(agreement);
        // Auto-calculate totals from cost_rows if available
        if (agreement?.cost_rows) {
          try {
            const rows = JSON.parse(agreement.cost_rows);
            const eduTotal = rows.reduce((s, r) => s + (parseFloat(r.edu) || 0), 0);
            const foodTotal = rows.reduce((s, r) => s + (parseFloat(r.food) || 0), 0);
            const lodgingTotal = rows.reduce((s, r) => s + (parseFloat(r.lodging) || 0), 0);
            if (eduTotal > 0 || foodTotal > 0 || lodgingTotal > 0) {
              setForm(prev => ({
                ...prev,
                education_fee: eduTotal > 0 ? String(eduTotal) : prev.education_fee,
                food_fee: foodTotal > 0 ? String(foodTotal) : prev.food_fee,
                dormitory_fee: lodgingTotal > 0 ? String(lodgingTotal) : prev.dormitory_fee,
              }));
            }
          } catch {}
        }
      })
      .catch(() => toast.error(t('common.failedToLoad')))
      .finally(() => setLoadingFull(false));
  };

  const handleBack = () => {
    setStep('list');
    setSelected(null);
    setFullAgreement(null);
  };

  const total = (parseFloat(form.education_fee) || 0) + (parseFloat(form.food_fee) || 0) +
    (parseFloat(form.dormitory_fee) || 0) + (parseFloat(form.exit_exam_fee) || 0);

  const filtered = agreements.filter(ag => {
    const q = search.toLowerCase();
    const matchSearch = !q || ag.full_name?.toLowerCase().includes(q) || ag.student_number?.toLowerCase().includes(q);
    const matchDept = !filterDept || ag.department === filterDept;
    return matchSearch && matchDept;
  });

  const handleAssign = async () => {
    if (!selected) return;
    if (!form.education_fee || !form.food_fee || !form.dormitory_fee) {
      toast.error(t('costOfficer.costAssignFailed'));
      return;
    }
    setSubmitting(true);
    try {
      await costAPI.assign({
        agreement_id: selected.id,
        education_fee: parseFloat(form.education_fee),
        food_fee: parseFloat(form.food_fee),
        dormitory_fee: parseFloat(form.dormitory_fee),
        exit_exam_fee: parseFloat(form.exit_exam_fee) || 500,
      });
      toast.success(t('costOfficer.costAssigned'));
      setSelected(null);
      setFullAgreement(null);
      setStep('list');
      setForm({ education_fee: '', food_fee: '', dormitory_fee: '', exit_exam_fee: '500' });
      fetchAgreements();
    } catch (err) {
      toast.error(err.response?.data?.message || t('costOfficer.costAssignFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  const renderCostTable = (dataKey, defaultRows) => {
    let rows = [];
    try { rows = JSON.parse(fullAgreement?.[dataKey] || '[]'); } catch {}
    if (!rows.length) rows = Array.from({ length: defaultRows }, (_, i) => ({ year: `Year ${i + 1}`, edu: '', food: '', lodging: '' }));
    const gt = rows.reduce((s, r) => s + (parseFloat(r.edu) || 0) + (parseFloat(r.food) || 0) + (parseFloat(r.lodging) || 0), 0);
    const totalEdu = rows.reduce((s, r) => s + (parseFloat(r.edu) || 0), 0);
    const totalFood = rows.reduce((s, r) => s + (parseFloat(r.food) || 0), 0);
    const totalLodging = rows.reduce((s, r) => s + (parseFloat(r.lodging) || 0), 0);
    return (
      <table className="cost-table mt-1" style={{ fontFamily: 'Inter, sans-serif' }}>
        <thead>
          <tr>
            <th style={{ width: '18%' }}>Year</th>
            <th style={{ width: '22%', textAlign: 'right' }}>Education</th>
            <th style={{ width: '20%', textAlign: 'right' }}>Food</th>
            <th style={{ width: '20%', textAlign: 'right' }}>Dormitary</th>
            <th style={{ width: '20%', textAlign: 'right' }}>Total</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const rowTotal = (parseFloat(r.edu) || 0) + (parseFloat(r.food) || 0) + (parseFloat(r.lodging) || 0);
            return (
              <tr key={i}>
                <td>{r.year}</td>
                <td style={{ textAlign: 'right' }}>{r.edu ? parseFloat(r.edu).toLocaleString() : ''}</td>
                <td style={{ textAlign: 'right' }}>{r.food ? parseFloat(r.food).toLocaleString() : ''}</td>
                <td style={{ textAlign: 'right' }}>{r.lodging ? parseFloat(r.lodging).toLocaleString() : ''}</td>
                <td style={{ textAlign: 'right', fontWeight: rowTotal > 0 ? 600 : 400 }}>{rowTotal > 0 ? rowTotal.toLocaleString() : ''}</td>
              </tr>
            );
          })}
          {(totalEdu > 0 || totalFood > 0 || totalLodging > 0) && (
            <tr style={{ background: '#eef2f9', fontWeight: 600 }}>
              <td style={{ fontSize: '0.75rem', color: '#1a3c6e' }}>Column Total</td>
              <td style={{ textAlign: 'right', color: '#1a3c6e' }}>{totalEdu > 0 ? totalEdu.toLocaleString() : ''}</td>
              <td style={{ textAlign: 'right', color: '#1a3c6e' }}>{totalFood > 0 ? totalFood.toLocaleString() : ''}</td>
              <td style={{ textAlign: 'right', color: '#1a3c6e' }}>{totalLodging > 0 ? totalLodging.toLocaleString() : ''}</td>
              <td></td>
            </tr>
          )}
          <tr className="grand-total-row">
            <td colSpan={4} style={{ textAlign: 'right' }}>Grand Total</td>
            <td style={{ textAlign: 'right' }}>{gt > 0 ? gt.toLocaleString() : ''}</td>
          </tr>
        </tbody>
      </table>
    );
  };

  return (
    <Layout 
      title={t('costOfficer.assignCostTitle')}
    >


      {/* Stat Cards — only on list */}
      {step === 'list' && (
        <div className="row g-3 mb-4">
          <div className="col-md-6">
            <div className="stat-card stat-card-clickable"
              onClick={() => tableRef.current?.scrollIntoView({ behavior: 'smooth' })}>
              <div className="d-flex align-items-center gap-3">
                <div className="stat-icon" style={{ background: '#fef3c7' }}>
                  <i className="bi bi-hourglass-split" style={{ color: '#d97706' }}></i>
                </div>
                <div>
                  <div className="stat-label">{t('costOfficer.pendingCostAssignment')}</div>
                  <div className="stat-value">{loadingAg ? '...' : agreements.length}</div>
                </div>
              </div>
            </div>
          </div>
          <div className="col-md-6">
            <div className="stat-card">
              <div className="d-flex align-items-center gap-3">
                <div className="stat-icon" style={{ background: '#ede9fe' }}>
                  <i className="bi bi-building" style={{ color: '#7c3aed' }}></i>
                </div>
                <div>
                  <div className="stat-label">{t('nav.departments')}</div>
                  <div className="stat-value">{loadingAg ? '...' : new Set(agreements.map(a => a.department)).size}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Breadcrumb */}
      <div className="d-flex align-items-center gap-2 mb-3 small text-muted">
        <span style={{ cursor: step !== 'list' ? 'pointer' : 'default', fontWeight: step === 'list' ? 600 : 400, color: '#1a3c6e' }}
          onClick={() => step !== 'list' && handleBack()}>
          <i className="bi bi-people me-1"></i>{t('common.students')}
        </span>
        {step === 'view' && (
          <>
            <i className="bi bi-chevron-right" style={{ fontSize: '0.65rem' }}></i>
            <span style={{ fontWeight: 600, color: '#1a3c6e' }}>
              <i className="bi bi-file-text me-1"></i>{selected?.full_name}
            </span>
          </>
        )}
      </div>

      {/* STEP 1: Student List */}
      {step === 'list' && (
        <div className="table-card" ref={tableRef}>
          <div className="table-header">
            <h6>{t('costOfficer.pendingCostAssignment')}</h6>
            <div className="d-flex gap-2 align-items-center flex-wrap">
              <input type="text" className="form-control form-control-sm" style={{ width: 200 }}
                placeholder={t('costOfficer.searchStudents')} value={search}
                onChange={e => setSearch(e.target.value)} />
              <select className="form-select form-select-sm" style={{ width: 180 }}
                value={filterDept} onChange={e => setFilterDept(e.target.value)}>
                <option value="">{t('common.allDepartments')}</option>
                {[...new Set(agreements.map(a => a.department))].filter(Boolean).sort().map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
              {(search || filterDept) && (
                <button className="btn btn-sm btn-outline-secondary" onClick={() => { setSearch(''); setFilterDept(''); }}>
                  <i className="bi bi-x-circle me-1"></i>{t('common.clear')}
                </button>
              )}
            </div>
          </div>
          <div className="table-responsive">
            <table className="table mb-0">
              <thead>
                <tr><th>{t('common.student')}</th><th>{t('common.department')}</th><th>{t('common.actions')}</th></tr>
              </thead>
              <tbody>
                {loadingAg ? (
                  <tr><td colSpan={3} className="text-center py-4"><div className="spinner-border spinner-border-sm text-primary"></div></td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={3}><div className="empty-state"><i className="bi bi-check-all"></i>{search || filterDept ? t('common.noMatchingResults') : t('costOfficer.noVerifiedAgreements')}</div></td></tr>
                ) : filtered.map(ag => (
                  <tr key={ag.id} style={{ cursor: 'pointer' }} onClick={() => handleSelect(ag)}>
                    <td>
                      <div className="fw-semibold">{ag.full_name}</div>
                      <div className="text-muted small">{ag.student_number}</div>
                    </td>
                    <td>{ag.department}</td>
                    <td>
                      <button className="btn btn-sm btn-outline-primary" onClick={e => { e.stopPropagation(); handleSelect(ag); }}>
                        <i className="bi bi-eye me-1"></i>{t('common.view')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* STEP 2: Agreement (left) + Assign Cost form (right) */}
      {step === 'view' && (
        <div className="row g-3 align-items-start">

          {/* Left: Agreement Paper — scrollable */}
          <div className="col-lg-8" style={{ maxHeight: 'calc(100vh - 230px)', overflowY: 'auto' }}>
            <div className="d-flex align-items-center justify-content-between mb-3">
              <div>
                <h6 className="fw-semibold mb-0">{selected?.full_name}</h6>
                <div className="text-muted small">{selected?.student_number} — {selected?.department}</div>
              </div>
              <button className="btn btn-sm btn-outline-secondary" onClick={handleBack}>
                <i className="bi bi-arrow-left me-1"></i>{t('common.back')}
              </button>
            </div>

            {loadingFull ? (
              <div className="text-center py-5"><div className="spinner-border text-primary"></div></div>
            ) : fullAgreement ? (
              <div className="agreement-paper" style={{ fontSize: '0.78rem', padding: '1.5rem 2rem' }}>

                <div className="agreement-header">
                  <div className="agreement-header-center">
                    <h4 className="agreement-header-title" style={{ fontSize: '1rem' }}>BAHIR DAR UNIVERSITY</h4>
                    <div className="agreement-header-institute" style={{ fontSize: '0.75rem' }}>Bahir Dar Institute of Technology (BiT)</div>
                    <div className="agreement-header-formtitle">Cost-Sharing Agreement Form for Regular Students (5-Year Program)</div>
                  </div>
                </div>
                <div className="agreement-header-divider"></div>

                {/* Section 1 */}
                <div className="agreement-section">
                  <div className="section-title"><span className="section-num">1.</span> PERSONAL INFORMATION</div>
                  <div className="row g-2 mt-1">
                    {[['First Name', fullAgreement.full_name?.split(' ')[0]||'—'],["Father's Name",fullAgreement.full_name?.split(' ')[1]||'—'],["Grandfather's Name",fullAgreement.full_name?.split(' ')[2]||'—'],['ID Number',fullAgreement.student_number],['Gender',fullAgreement.gender||'—'],['Birth Date',fullAgreement.birth_date?new Date(fullAgreement.birth_date).toLocaleDateString():'—']].map(([l,v])=>(
                      <div className="col-md-4" key={l}><label className="field-label">{l}</label><div className="field-input" style={{borderBottomStyle:'dotted',color:'#222',fontSize:'0.8rem'}}>{v}</div></div>
                    ))}
                  </div>
                </div>

                {/* Section 2 */}
                <div className="agreement-section">
                  <div className="section-title"><span className="section-num">2.</span> ACADEMIC DETAILS</div>
                  <div className="row g-2 mt-1">
                    {[['Institute / College',fullAgreement.faculty||'Bahir Dar Institute of Technology'],['Department',fullAgreement.department],['Enrollment Year',fullAgreement.enrollment_year||'—'],['Graduation Year',fullAgreement.year_of_graduation||'—'],['Previous School',fullAgreement.prev_school||'—']].map(([l,v])=>(
                      <div className="col-md-4" key={l}><label className="field-label">{l}</label><div className="field-input" style={{borderBottomStyle:'dotted',color:'#222',fontSize:'0.8rem'}}>{v}</div></div>
                    ))}
                  </div>
                </div>

                {/* Section 3 */}
                <div className="agreement-section">
                  <div className="section-title"><span className="section-num">3.</span> PAYMENT MODE &amp; CONDITIONS</div>
                  <div className="payment-mode-box mt-1">
                    {[{value:'professional_service',label:'By providing professional service'},{value:'cash_deduction',label:'By cash deduction after graduation'}].map(opt=>(
                      <label key={opt.value} className="payment-option">
                        <input type="checkbox" readOnly checked={!!fullAgreement.payment_mode?.split(',').includes(opt.value)} style={{accentColor:'#1a3c6e',width:13,height:13}}/>
                        <span style={{fontSize:'0.8rem'}}>{opt.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Section 4 */}
                <div className="agreement-section">
                  <div className="section-title"><span className="section-num">4.</span> COST BREAKDOWN (EDUCATIONAL, FOOD, &amp; DORMITARY)</div>
                  {renderCostTable('cost_rows', 5)}
                </div>

                {/* Section 5 */}
                <div className="agreement-section">
                  <div className="section-title"><span className="section-num">5.</span> FOR SPECIAL CASE</div>
                  {renderCostTable('special_rows', 2)}
                </div>

                {/* Declaration */}
                <div className="declaration-box mt-2">
                  <p className="mb-0" style={{fontSize:'0.72rem',fontStyle:'italic',color:'#444'}}>
                    I, the undersigned student, hereby agree to abide by the Council of Ministers Regulation No. 91/1995.
                    I confirm my commitment to settle the total cost sharing expenses incurred during my stay at
                    Bahir Dar University through the agreed payment method after graduation.
                  </p>
                </div>

              </div>
            ) : <div className="text-muted small text-center py-3">No agreement details found.</div>}
          </div>

          {/* Right: Assign Cost Form — sticky */}
          <div className="col-lg-4">
            <div className="form-card" style={{ position: 'sticky', top: '1rem' }}>
              <h6 className="fw-semibold mb-1">{t('costOfficer.assignCostTitle')}</h6>
              <div className="text-muted small mb-3">{selected?.full_name} — {selected?.student_number}</div>

              {selected?.dept_total_fee && (
                <div className="alert alert-info py-2 small mb-3">
                  <i className="bi bi-info-circle me-1"></i>
                  {t('common.department')}: <strong>{selected.department}</strong>
                </div>
              )}

              {[
                { key: 'education_fee', label: t('costOfficer.educationFee') },
                { key: 'food_fee', label: t('costOfficer.foodFee') },
                { key: 'dormitory_fee', label: t('costOfficer.dormitoryFee') },
                { key: 'exit_exam_fee', label: t('costOfficer.exitExamFee'), hint: 'default: 500' },
              ].map(({ key, label, hint }) => (
                <div className="mb-3" key={key}>
                  <label className="form-label">{label}{hint && <span className="text-muted small ms-1">({hint})</span>}</label>
                  <input type="number" className="form-control" value={form[key]}
                    onChange={e => setForm({ ...form, [key]: e.target.value })}
                    placeholder="0.00" min="0" step="0.01" />
                </div>
              ))}

              <div className="p-3 rounded mb-3" style={{ background: '#f0f4f8' }}>
                <div className="d-flex justify-content-between fw-bold">
                  <span>{t('costOfficer.totalFee')}</span>
                  <span className="text-primary">{total.toLocaleString()} ETB</span>
                </div>
              </div>

              <button className="btn btn-primary w-100" onClick={handleAssign} disabled={submitting}>
                {submitting && <span className="spinner-border spinner-border-sm me-1"></span>}
                <i className="bi bi-check-circle me-1"></i>{t('costOfficer.assignCostBtn')}
              </button>
            </div>
          </div>

        </div>
      )}

    </Layout>
  );
}

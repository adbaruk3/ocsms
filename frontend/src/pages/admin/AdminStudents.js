import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import StatusBadge from '../../components/Common/StatusBadge';
import Pagination from '../../components/Common/Pagination';
import { registrarAPI, costAPI } from '../../services/api';
import { toast } from 'react-toastify';
import { useTranslation } from 'react-i18next';

export default function AdminStudents() {
  const { t } = useTranslation();
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [departments, setDepartments] = useState([]);
  const [selected, setSelected] = useState(null);
  const [confirm, setConfirm] = useState({ show: false, student: null });

  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterAgreement, setFilterAgreement] = useState('');
  const [filterPayment, setFilterPayment] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    costAPI.getDepartments().then(res => setDepartments(res.data.departments)).catch(() => {});
  }, []);

  const fetchStudents = () => {
    setLoading(true);
    const hasClientFilters = filterAgreement || filterPayment || filterStatus;
    registrarAPI.getStudents({
      search, page: hasClientFilters ? 1 : page,
      limit: hasClientFilters ? 10000 : 20,
      department: filterDept || undefined,
    })
      .then(res => { setStudents(res.data.students); setPagination(hasClientFilters ? null : res.data.pagination); })
      .catch(() => toast.error(t('registrar.failedToLoadStudents')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchStudents(); }, [search, page, filterDept, filterAgreement, filterPayment, filterStatus]); // eslint-disable-line

  const resetFilters = () => {
    setSearch(''); setFilterDept('');
    setFilterAgreement(''); setFilterPayment(''); setFilterStatus('');
    setPage(1);
  };

  const filtered = students.filter(s => {
    if (filterAgreement) {
      if (filterAgreement === 'none' && s.agreement_status) return false;
      if (filterAgreement !== 'none' && s.agreement_status !== filterAgreement) return false;
    }
    if (filterPayment === 'paid' && !s.payment_id) return false;
    if (filterPayment === 'unpaid' && s.payment_id) return false;
    if (filterStatus === 'active' && !s.is_active) return false;
    if (filterStatus === 'inactive' && s.is_active) return false;
    return true;
  });

  const handleToggleActive = async (s) => {
    try {
      await registrarAPI.updateStudent(s.id, {
        full_name: s.full_name, first_name: s.first_name, father_name: s.father_name,
        grandfather_name: s.grandfather_name, gender: s.gender, faculty: s.faculty,
        department_id: s.department_id, enrollment_type: s.enrollment_type,
        year_of_study: s.year_of_study, phone: s.phone, email: s.email,
        is_active: !s.is_active
      });
      toast.success(s.is_active ? t('admin.userDeactivated') : t('admin.userActivated'));
      fetchStudents();
      if (selected?.id === s.id) setSelected({ ...selected, is_active: !s.is_active });
    } catch (err) {
      toast.error(err.response?.data?.message || t('common.error'));
    }
  };

  const handleResetPassword = async () => {
    const s = confirm.student;
    setConfirm({ show: false, student: null });
    try {
      const res = await registrarAPI.resetStudentPassword(s.id);
      toast.success(`${t('registrar.passwordResetSuccess')}: ${res.data.temporary_password}`);
    } catch {
      toast.error(t('registrar.passwordResetFailed'));
    }
  };

  const hasFilters = filterDept || filterAgreement || filterPayment || filterStatus;

  return (
    <Layout title={t('admin.adminStudents')}>
      <div className="table-card">
        <div className="table-header">
          <h6>{t('common.students')} ({hasFilters ? filtered.length : (pagination?.total || 0)})</h6>
          <div className="d-flex gap-2 flex-wrap align-items-center">
            <input type="text" className="form-control form-control-sm" style={{ width: 200 }}
              placeholder={t('common.search') + '...'} value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
        </div>

        {/* Filter Bar */}
        <div className="px-3 py-2 border-bottom d-flex gap-2 flex-wrap align-items-center"
          style={{ background: '#f7fafc' }}>
          <small className="text-muted fw-semibold me-1">{t('common.filter')}:</small>

          <select className="form-select form-select-sm" style={{ width: 160 }}
            value={filterDept} onChange={e => { setFilterDept(e.target.value); setPage(1); }}>
            <option value="">{t('common.allDepartments')}</option>
            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>

          <select className="form-select form-select-sm" style={{ width: 150 }}
            value={filterAgreement} onChange={e => { setFilterAgreement(e.target.value); setPage(1); }}>
            <option value="">{t('common.agreements')}</option>
            <option value="none">{t('common.noData')}</option>
            <option value="PENDING">{t('common.pending')}</option>
            <option value="VERIFIED">{t('common.verified')}</option>
            <option value="REJECTED">{t('common.rejected')}</option>
            <option value="APPROVED">{t('common.approved')}</option>
          </select>

          <select className="form-select form-select-sm" style={{ width: 120 }}
            value={filterPayment} onChange={e => { setFilterPayment(e.target.value); setPage(1); }}>
            <option value="">{t('common.payments')}</option>
            <option value="paid">{t('common.paid')}</option>
            <option value="unpaid">{t('common.unpaid')}</option>
          </select>

          <select className="form-select form-select-sm" style={{ width: 120 }}
            value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }}>
            <option value="">{t('common.allStatuses')}</option>
            <option value="active">{t('common.active')}</option>
            <option value="inactive">{t('common.inactive')}</option>
          </select>

          {hasFilters && (
            <button className="btn btn-sm btn-outline-secondary" onClick={resetFilters}>
              <i className="bi bi-x-circle me-1"></i>{t('common.clear')}
            </button>
          )}
        </div>

        <div className="table-responsive">
          <table className="table mb-0">
            <thead>
              <tr>
                <th>{t('common.student')}</th>
                <th>{t('common.department')}</th>
                <th>{t('common.agreement')}</th>
                <th>{t('common.payment')}</th>
                <th>{t('common.status')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="text-center py-4">
                  <div className="spinner-border spinner-border-sm text-primary"></div>
                </td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6}>
                  <div className="empty-state"><i className="bi bi-people"></i>{t('admin.noStudentsFound')}</div>
                </td></tr>
              ) : filtered.map(s => (
                <tr key={s.id}>
                  <td>
                    <div className="fw-semibold">{s.full_name}</div>
                    <div className="text-muted small">{s.student_id}</div>
                  </td>
                  <td>{s.department_name || '—'}</td>
                  <td>{s.agreement_status ? <StatusBadge status={s.agreement_status} /> : <span className="text-muted small">{t('common.noData')}</span>}</td>
                  <td>{s.payment_id ? <span className="status-badge badge-paid">{t('common.paid')}</span> : <span className="text-muted small">—</span>}</td>
                  <td>
                    <span className={`status-badge ${s.is_active ? 'badge-verified' : 'badge-rejected'}`}>
                      {s.is_active ? t('common.active') : t('common.inactive')}
                    </span>
                  </td>
                  <td>
                    <div className="d-flex gap-1">
                      <button className="btn btn-sm btn-outline-primary" title={t('common.view')} onClick={() => setSelected(s)}>
                        <i className="bi bi-eye"></i>
                      </button>
                      <button className={`btn btn-sm ${s.is_active ? 'btn-outline-warning' : 'btn-outline-success'}`}
                        title={s.is_active ? t('admin.deactivate') : t('admin.activate')} onClick={() => handleToggleActive(s)}>
                        <i className={`bi ${s.is_active ? 'bi-person-dash' : 'bi-person-check'}`}></i>
                      </button>
                      <button className="btn btn-sm btn-outline-secondary" title={t('admin.resetPassword')}
                        onClick={() => setConfirm({ show: true, student: s })}>
                        <i className="bi bi-key"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!hasFilters && <Pagination pagination={pagination} onPageChange={setPage} />}
      </div>

      {/* Detail Modal */}
      {selected && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h6 className="modal-title fw-semibold"><i className="bi bi-person-badge me-2 text-primary"></i>{t('common.student')}</h6>
                <button className="btn-close" onClick={() => setSelected(null)}></button>
              </div>
              <div className="modal-body">
                <div className="row g-3 mb-3">
                  {[
                    [t('profile.fullName'), selected.full_name],
                    [t('registrar.studentId'), selected.student_id],
                    [t('common.department'), selected.department_name || '—'],
                    [t('common.faculty'), selected.faculty || '—'],
                    [t('common.gender'), selected.gender],
                    [t('profile.graduationYear'), selected.year_of_graduation || '—'],
                  ].map(([label, value]) => (
                    <div className="col-md-4" key={label}>
                      <div className="text-muted" style={{ fontSize: '0.75rem' }}>{label}</div>
                      <div className="fw-semibold small">{value}</div>
                    </div>
                  ))}
                </div>
                <div className="row g-2">
                  {[
                    { label: t('common.agreement'), content: selected.agreement_status ? <StatusBadge status={selected.agreement_status} /> : <span className="text-muted small">{t('common.notSubmitted')}</span> },
                    { label: t('common.payment'), content: selected.payment_id ? <span className="status-badge badge-paid">{t('common.paid')}</span> : <span className="text-muted small">{t('common.unpaid')}</span> },
                    { label: t('common.status'), content: <span className={`status-badge ${selected.is_active ? 'badge-verified' : 'badge-rejected'}`}>{selected.is_active ? t('common.active') : t('common.inactive')}</span> },
                  ].map(({ label, content }) => (
                    <div className="col-md-4" key={label}>
                      <div className="p-3 rounded text-center" style={{ background: '#f7fafc', border: '1px solid #e2e8f0' }}>
                        <div className="text-muted small mb-1">{label}</div>
                        {content}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="modal-footer">
                <button className={`btn btn-sm ${selected.is_active ? 'btn-outline-warning' : 'btn-outline-success'}`}
                  onClick={() => handleToggleActive(selected)}>
                  <i className={`bi ${selected.is_active ? 'bi-person-dash' : 'bi-person-check'} me-1`}></i>
                  {selected.is_active ? t('admin.deactivate') : t('admin.activate')}
                </button>
                <button className="btn btn-sm btn-outline-secondary"
                  onClick={() => { setConfirm({ show: true, student: selected }); setSelected(null); }}>
                  <i className="bi bi-key me-1"></i>{t('admin.resetPassword')}
                </button>
                <button className="btn btn-sm btn-secondary" onClick={() => setSelected(null)}>{t('common.close')}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reset Password Confirm */}
      {confirm.show && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-sm">
            <div className="modal-content">
              <div className="modal-header border-0 pb-0">
                <div className="d-flex align-items-center gap-2">
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>
                    <i className="bi bi-key text-warning"></i>
                  </div>
                  <h6 className="modal-title fw-bold mb-0">{t('admin.resetPassword')}</h6>
                </div>
              </div>
              <div className="modal-body pt-2">
                <p className="text-muted small mb-0">
                  {t('admin.resetPassword')} — <strong>{confirm.student?.full_name}</strong>?
                  <br />{t('common.password')}: <code className="text-dark">BDU@{confirm.student?.student_id}</code>
                </p>
              </div>
              <div className="modal-footer border-0 pt-0">
                <button className="btn btn-sm btn-outline-secondary" onClick={() => setConfirm({ show: false, student: null })}>{t('common.cancel')}</button>
                <button className="btn btn-sm btn-warning text-white" onClick={handleResetPassword}>
                  <i className="bi bi-key me-1"></i>{t('common.reset')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}

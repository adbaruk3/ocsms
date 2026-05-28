import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import Pagination from '../../components/Common/Pagination';
import { registrarAPI, costAPI } from '../../services/api';
import { toast } from 'react-toastify';
import { useTranslation } from 'react-i18next';

const emptyForm = {
  student_id: '', first_name: '', father_name: '', grandfather_name: '',
  gender: 'Male', department_id: '', faculty: '', year_of_graduation: '',
  // kept for backend compatibility
  full_name: '', enrollment_type: 'Regular', year_of_study: 1,
  academic_year: '2026/27', phone: '', email: ''
};

export default function ManageStudents() {
  const { t } = useTranslation();
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editStudent, setEditStudent] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [confirm, setConfirm] = useState({ show: false, type: '', student: null });
  const [clearConfirm, setClearConfirm] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [filterDept, setFilterDept] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  useEffect(() => {
    costAPI.getDepartments().then(res => setDepartments(res.data.departments)).catch(() => {});
  }, []);

  const fetchStudents = () => {
    setLoading(true);
    registrarAPI.getStudents({ search, page, limit: 15, department: filterDept || undefined })
      .then(res => { setStudents(res.data.students); setPagination(res.data.pagination); })
      .catch(() => toast.error(t('registrar.failedToLoadStudents')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchStudents(); }, [search, page, filterDept]); // eslint-disable-line

  const resetFilters = () => {
    setSearch(''); setFilterDept(''); setFilterStatus(''); setPage(1);
  };

  const hasFilters = filterDept || filterStatus || search;

  const filtered = students.filter(s => {
    if (filterStatus === 'active' && !s.is_active) return false;
    if (filterStatus === 'inactive' && s.is_active) return false;
    return true;
  });

  const openCreate = () => { setEditStudent(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (s) => {
    setEditStudent(s);
    setForm({
      student_id: s.student_id,
      first_name: s.first_name || '',
      father_name: s.father_name || '',
      grandfather_name: s.grandfather_name || '',
      gender: s.gender,
      department_id: s.department_id,
      faculty: s.faculty || '',
      year_of_graduation: s.year_of_graduation || '',
      // kept for backend compatibility
      full_name: s.full_name,
      enrollment_type: s.enrollment_type,
      year_of_study: s.year_of_study,
      academic_year: s.academic_year,
      phone: s.phone || '',
      email: s.email || ''
    });
    setFormErrors([]);
    setShowModal(true);
  };

  const validateStudent = () => {
    const errors = [];
    if (!form.student_id.trim()) {
      errors.push(t('common.requiredField', { field: t('registrar.studentId') }));
    }
    if (!form.first_name.trim()) {
      errors.push(t('common.requiredField', { field: t('registrar.firstName') }));
    }
    if (!form.department_id) {
      errors.push(t('common.requiredField', { field: t('common.department') }));
    }
    if (form.academic_year && !/^\d{4}\/\d{2}$/.test(form.academic_year)) {
      errors.push(t('common.invalidAcademicYear'));
    }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      errors.push(t('common.invalidEmail'));
    }
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = validateStudent();
    if (errors.length) {
      setFormErrors(errors);
      return;
    }
    setFormErrors([]);
    setSubmitting(true);
    // Auto-build full_name from parts
    const fullName = [form.first_name, form.father_name, form.grandfather_name]
      .filter(Boolean).join(' ') || form.full_name;
    const submitData = { ...form, full_name: fullName };
    try {
      if (editStudent) {
        await registrarAPI.updateStudent(editStudent.id, submitData);
        toast.success(t('registrar.studentUpdated'));
      } else {
        const res = await registrarAPI.createStudent(submitData);
        toast.success(`${t('registrar.studentCreated')} — ${res.data.credentials?.username} / ${res.data.credentials?.password}`);
      }
      setShowModal(false);
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || t('common.error'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirm = async () => {
    const { type, student: s } = confirm;
    setConfirm({ show: false, type: '', student: null });
    try {
      if (type === 'delete') {
        await registrarAPI.deleteStudent(s.id);
        toast.success(t('registrar.studentDeleted'));
        fetchStudents();
      } else if (type === 'toggle') {
        await registrarAPI.updateStudent(s.id, {
          full_name: s.full_name, first_name: s.first_name, father_name: s.father_name,
          grandfather_name: s.grandfather_name, gender: s.gender, faculty: s.faculty,
          department_id: s.department_id, enrollment_type: s.enrollment_type,
          year_of_study: s.year_of_study, phone: s.phone, email: s.email,
          is_active: !s.is_active
        });
        toast.success(s.is_active ? t('admin.userDeactivated') : t('admin.userActivated'));
        fetchStudents();
      } else if (type === 'reset') {
        const res = await registrarAPI.resetStudentPassword(s.id);
        toast.success(`${t('registrar.passwordResetSuccess')}: ${res.data.temporary_password}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || t('common.error'));
    }
  };

  const handleClearAll = async () => {
    setClearConfirm(false);
    setClearing(true);
    try {
      await registrarAPI.clearAllStudents();
      toast.success(t('registrar.allStudentsCleared'));
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || t('common.error'));
    } finally {
      setClearing(false);
    }
  };

  return (
    <Layout title={t('registrar.manageStudents')}>
      <div className="table-card">
        <div className="table-header">
          <h6>{t('common.students')}</h6>
          <div className="d-flex gap-2">
            <input type="text" className="form-control form-control-sm" style={{ width: 220 }}
              placeholder={t('registrar.searchStudents')} value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }} />
            <button className="btn btn-danger btn-sm" onClick={() => setClearConfirm(true)} disabled={clearing}>
              <i className="bi bi-trash3 me-1"></i>{t('registrar.clearAll')}
            </button>
            <button className="btn btn-primary btn-sm" onClick={openCreate}>
              <i className="bi bi-plus-lg me-1"></i>{t('registrar.addStudent')}
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="px-3 py-2 border-bottom d-flex gap-2 flex-wrap align-items-center" style={{ background: '#f7fafc' }}>
          <small className="text-muted fw-semibold me-1">{t('common.filter')}:</small>
          <select className="form-select form-select-sm" style={{ width: 170 }}
            value={filterDept} onChange={e => { setFilterDept(e.target.value); setPage(1); }}>
            <option value="">{t('common.allDepartments')}</option>
            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select className="form-select form-select-sm" style={{ width: 125 }}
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
              <tr><th>{t('common.student')}</th><th>{t('common.department')}</th><th>{t('common.status')}</th><th>{t('common.actions')}</th></tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} className="text-center py-4"><div className="spinner-border spinner-border-sm text-primary"></div></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={4}><div className="empty-state"><i className="bi bi-people"></i>{t('registrar.noStudentsFound')}</div></td></tr>
              ) : filtered.map(s => (
                <tr key={s.id}>
                  <td>
                    <div className="fw-semibold">{s.full_name}</div>
                    <div className="text-muted small">{s.student_id}</div>
                  </td>
                  <td>{s.department_name}</td>
                  <td>
                    <span className={`status-badge ${s.is_active ? 'badge-verified' : 'badge-rejected'}`}>
                      {s.is_active ? t('common.active') : t('common.inactive')}
                    </span>
                  </td>
                  <td>
                    <div className="d-flex gap-1">
                      <button className="btn btn-sm btn-outline-primary" title={t('common.edit')} onClick={() => openEdit(s)}>
                        <i className="bi bi-pencil"></i>
                      </button>
                      <button className="btn btn-sm btn-outline-danger" title={t('common.delete')}
                        onClick={() => setConfirm({ show: true, type: 'delete', student: s })}>
                        <i className="bi bi-trash"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h6 className="modal-title fw-semibold">{editStudent ? t('registrar.editStudent') : t('registrar.createStudent')}</h6>
                <button className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  {formErrors.length > 0 && (
                    <div className="alert alert-danger mb-3">
                      <strong>{t('common.validationErrors')}</strong>
                      <ul className="mb-0 mt-2 ps-3">
                        {formErrors.map((error) => <li key={error}>{error}</li>)}
                      </ul>
                    </div>
                  )}
                  <div className="row g-3">
                    <div className="col-md-4">
                      <label className="form-label">{t('registrar.studentId')}</label>
                      <input type="text" className="form-control" value={form.student_id}
                        onChange={e => setForm({ ...form, student_id: e.target.value })}
                        required disabled={!!editStudent} />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">{t('registrar.firstName')} <span className="text-danger">*</span></label>
                      <input type="text" className="form-control" value={form.first_name}
                        onChange={e => setForm({ ...form, first_name: e.target.value })} required />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">{t('registrar.fatherName')}</label>
                      <input type="text" className="form-control" value={form.father_name}
                        onChange={e => setForm({ ...form, father_name: e.target.value })} />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">{t('registrar.grandfatherName')}</label>
                      <input type="text" className="form-control" value={form.grandfather_name}
                        onChange={e => setForm({ ...form, grandfather_name: e.target.value })} />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">{t('common.gender')}</label>
                      <div className="d-flex gap-3 mt-1">
                        <div className="form-check">
                          <input className="form-check-input" type="radio" name="gender" id="genderMale"
                            value="Male" checked={form.gender === 'Male'}
                            onChange={e => setForm({ ...form, gender: e.target.value })} />
                          <label className="form-check-label" htmlFor="genderMale">{t('common.male')}</label>
                        </div>
                        <div className="form-check">
                          <input className="form-check-input" type="radio" name="gender" id="genderFemale"
                            value="Female" checked={form.gender === 'Female'}
                            onChange={e => setForm({ ...form, gender: e.target.value })} />
                          <label className="form-check-label" htmlFor="genderFemale">{t('common.female')}</label>
                        </div>
                      </div>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">{t('common.faculty')}</label>
                      <input type="text" className="form-control" value={form.faculty}
                        onChange={e => setForm({ ...form, faculty: e.target.value })}
                        placeholder="e.g. Faculty of Engineering" />
                    </div>
                    <div className="col-md-8">
                      <label className="form-label">{t('common.department')} <span className="text-danger">*</span></label>
                      <select className="form-select" value={form.department_id}
                        onChange={e => setForm({ ...form, department_id: e.target.value })} required>
                        <option value="">{t('common.selectDepartment')}</option>
                        {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                      </select>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">{t('registrar.yearOfGraduation')}</label>
                      <input type="number" className="form-control" value={form.year_of_graduation || ''}
                        onChange={e => setForm({ ...form, year_of_graduation: e.target.value })}
                        placeholder="e.g. 2026" min="2020" max="2040" />
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowModal(false)}>{t('common.cancel')}</button>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
                    {submitting && <span className="spinner-border spinner-border-sm me-1"></span>}
                    {editStudent ? t('common.update') : t('common.create')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Dialog */}
      {confirm.show && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-sm">
            <div className="modal-content">
              <div className="modal-header border-0 pb-0">
                <div className="d-flex align-items-center gap-2">
                  <div style={{
                    width: 40, height: 40, borderRadius: 10, display: 'flex',
                    alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem',
                    background: confirm.type === 'delete' ? '#fee2e2'
                      : confirm.type === 'toggle' ? (confirm.student?.is_active ? '#fef3c7' : '#d1fae5')
                      : '#fef3c7'
                  }}>
                    <i className={`bi ${
                      confirm.type === 'delete' ? 'bi-trash text-danger'
                      : confirm.type === 'toggle' ? (confirm.student?.is_active ? 'bi-person-dash text-warning' : 'bi-person-check text-success')
                      : 'bi-key text-warning'
                    }`}></i>
                  </div>
                  <h6 className="modal-title fw-bold mb-0">
                    {confirm.type === 'delete' ? t('registrar.deleteStudent')
                      : confirm.type === 'toggle' ? (confirm.student?.is_active ? t('admin.deactivate') : t('admin.activate'))
                      : t('registrar.resetStudentPassword')}
                  </h6>
                </div>
              </div>
              <div className="modal-body pt-2">
                {confirm.type === 'delete' && (
                  <p className="text-muted small mb-0">
                    {t('common.areYouSure')} <strong>{confirm.student?.full_name}</strong>?
                    <br /><span className="text-danger">{t('common.thisActionCannotBeUndone')}</span>
                  </p>
                )}
                {confirm.type === 'toggle' && (
                  <p className="text-muted small mb-0">
                    {confirm.student?.is_active ? t('admin.deactivate') : t('admin.activate')} <strong>{confirm.student?.full_name}</strong>?
                  </p>
                )}
                {confirm.type === 'reset' && (
                  <p className="text-muted small mb-0">
                    {t('registrar.resetStudentPassword')} — <strong>{confirm.student?.full_name}</strong>?
                    <br />{t('common.password')}: <code className="text-dark">BDU@{confirm.student?.student_id}</code>
                  </p>
                )}
              </div>
              <div className="modal-footer border-0 pt-0">
                <button className="btn btn-sm btn-outline-secondary"
                  onClick={() => setConfirm({ show: false, type: '', student: null })}>
                  {t('common.cancel')}
                </button>
                <button
                  className={`btn btn-sm ${
                    confirm.type === 'delete' ? 'btn-danger'
                    : confirm.type === 'toggle' ? (confirm.student?.is_active ? 'btn-warning text-white' : 'btn-success')
                    : 'btn-warning text-white'
                  }`}
                  onClick={handleConfirm}>
                  <i className={`bi ${
                    confirm.type === 'delete' ? 'bi-trash'
                    : confirm.type === 'toggle' ? (confirm.student?.is_active ? 'bi-person-dash' : 'bi-person-check')
                    : 'bi-key'
                  } me-1`}></i>
                  {confirm.type === 'delete' ? t('common.delete')
                    : confirm.type === 'toggle' ? (confirm.student?.is_active ? t('admin.deactivate') : t('admin.activate'))
                    : t('common.reset')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Clear All Confirm */}
      {clearConfirm && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-sm">
            <div className="modal-content">
              <div className="modal-header border-0 pb-0">
                <div className="d-flex align-items-center gap-2">
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>
                    <i className="bi bi-trash3 text-danger"></i>
                  </div>
                  <h6 className="modal-title fw-bold mb-0">{t('registrar.clearAllStudents')}</h6>
                </div>
              </div>
              <div className="modal-body pt-2">
                <p className="text-muted small mb-0">
                  {t('registrar.confirmClearAll')}
                  <br /><span className="text-danger fw-semibold">{t('common.thisActionCannotBeUndone')}</span>
                </p>
              </div>
              <div className="modal-footer border-0 pt-0">
                <button className="btn btn-sm btn-outline-secondary" onClick={() => setClearConfirm(false)}>{t('common.cancel')}</button>
                <button className="btn btn-sm btn-danger" onClick={handleClearAll}>
                  <i className="bi bi-trash3 me-1"></i>{t('registrar.clearAll')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </Layout>
  );
}


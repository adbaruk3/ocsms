import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import Pagination from '../../components/Common/Pagination';
import { adminAPI, costAPI } from '../../services/api';
import { toast } from 'react-toastify';
import { useTranslation } from 'react-i18next';

const ROLES = ['admin', 'registrar', 'faculty_officer', 'cost_officer', 'revenue_officer', 'alumni_officer'];

const emptyForm = { username: '', email: '', full_name: '', role: 'faculty_officer', password: '', department_ids: [] };

export default function ManageUsers() {
  const { t } = useTranslation();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [confirm, setConfirm] = useState({ show: false, type: '', user: null });
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    costAPI.getDepartments().then(res => setDepartments(res.data.departments)).catch(() => {});
  }, []);

  const fetchUsers = () => {
    setLoading(true);
    adminAPI.getUsers({ search, page, limit: 15, role: filterRole || undefined })
      .then(res => { setUsers(res.data.users); setPagination(res.data.pagination); })
      .catch(() => toast.error(t('admin.failedToLoadUsers')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchUsers(); }, [search, page, filterRole]); // eslint-disable-line

  const filtered = filterStatus
    ? users.filter(u => filterStatus === 'active' ? u.is_active : !u.is_active)
    : users;

  const openCreate = () => { setEditUser(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (u) => {
    setEditUser(u);
    setForm({
      username: u.username, email: u.email || '', full_name: u.full_name,
      role: u.role, password: '',
      department_ids: u.departments ? u.departments.map(d => d.id) : []
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        username: form.username,
        full_name: form.full_name,
        role: form.role,
        department_ids: form.department_ids,
      };
      if (form.email.trim()) payload.email = form.email.trim();
      if (!editUser) {
        if (form.password.trim()) payload.password = form.password.trim();
      }

      if (editUser) {
        await adminAPI.updateUser(editUser.id, { ...payload, is_active: true });
        toast.success(t('admin.userUpdated'));
      } else {
        await adminAPI.createUser(payload);
        toast.success(t('admin.userCreated'));
      }
      setShowModal(false);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || t('common.error'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (u) => {
    try {
      await adminAPI.updateUser(u.id, { full_name: u.full_name, email: u.email, role: u.role, is_active: !u.is_active });
      toast.success(u.is_active ? t('admin.userDeactivated') : t('admin.userActivated'));
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || t('common.error'));
    }
  };

  const handleConfirmAction = async () => {
    const { type, user } = confirm;
    setConfirm({ show: false, type: '', user: null });
    try {
      if (type === 'reset') {
        await adminAPI.resetPassword(user.id, {});
        toast.success(`${t('admin.passwordReset')} — ${user.full_name}`);
      } else if (type === 'delete') {
        await adminAPI.deleteUser(user.id);
        toast.success(t('admin.userDeleted'));
        fetchUsers();
      } else if (type === 'toggle') {
        await handleToggleActive(user);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || t('common.error'));
    }
  };

  return (
    <Layout title={t('admin.manageUsers')}>
      <div className="table-card">
        <div className="table-header">
          <h6>{t('nav.manageUsers')}</h6>
          <div className="d-flex gap-2">
            <input type="text" className="form-control form-control-sm" style={{ width: 200 }}
              placeholder={t('common.search') + '...'} value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }} />
            <button className="btn btn-primary btn-sm" onClick={openCreate}>
              <i className="bi bi-plus-lg me-1"></i>{t('admin.addUser')}
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="px-3 py-2 border-bottom d-flex gap-2 flex-wrap align-items-center"
          style={{ background: '#f7fafc' }}>
          <small className="text-muted fw-semibold me-1">{t('common.filter')}:</small>
          <select className="form-select form-select-sm" style={{ width: 180 }}
            value={filterRole} onChange={e => { setFilterRole(e.target.value); setPage(1); }}>
            <option value="">{t('common.allRoles')}</option>
            {ROLES.map(r => <option key={r} value={r}>{t(`admin.roleLabels.${r}`, { defaultValue: r })}</option>)}
          </select>
          <select className="form-select form-select-sm" style={{ width: 130 }}
            value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">{t('common.allStatuses')}</option>
            <option value="active">{t('common.active')}</option>
            <option value="inactive">{t('common.inactive')}</option>
          </select>
          {(filterRole || filterStatus) && (
            <button className="btn btn-sm btn-outline-secondary"
              onClick={() => { setFilterRole(''); setFilterStatus(''); }}>
              <i className="bi bi-x-circle me-1"></i>{t('common.clear')}
            </button>
          )}
        </div>
        <div className="table-responsive">
          <table className="table mb-0">
            <thead>
              <tr>
                <th>{t('common.name')}</th>
                <th>{t('common.username')}</th>
                <th>{t('common.role')}</th>
                <th>{t('common.status')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="text-center py-4">
                  <div className="spinner-border spinner-border-sm text-primary"></div>
                </td></tr>
              ) : filtered.map(u => (
                <tr key={u.id}>
                  <td>
                    <div className="fw-semibold">{u.full_name}</div>
                    <div className="text-muted small">{u.email}</div>
                    {u.role === 'faculty_officer' && u.departments?.length > 0 && (
                      <div className="mt-1 d-flex flex-wrap gap-1">
                        {u.departments.map(d => (
                          <span key={d.id} className="badge bg-light text-dark border" style={{ fontSize: '0.65rem' }}>
                            {d.code}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td>{u.username}</td>
                  <td><span className="badge bg-light text-dark border">{t(`admin.roleLabels.${u.role}`, { defaultValue: u.role })}</span></td>
                  <td>
                    <span className={`status-badge ${u.is_active ? 'badge-verified' : 'badge-rejected'}`}>
                      {u.is_active ? t('common.active') : t('common.inactive')}
                    </span>
                  </td>
                  <td>
                    <div className="d-flex gap-1">
                      <button className="btn btn-sm btn-outline-primary" title={t('common.edit')} onClick={() => openEdit(u)}>
                        <i className="bi bi-pencil"></i>
                      </button>
                      <button
                        className={`btn btn-sm ${u.is_active ? 'btn-outline-warning' : 'btn-outline-success'}`}
                        title={u.is_active ? t('admin.deactivate') : t('admin.activate')}
                        onClick={() => setConfirm({ show: true, type: 'toggle', user: u })}>
                        <i className={`bi ${u.is_active ? 'bi-person-dash' : 'bi-person-check'}`}></i>
                      </button>
                      <button
                        className="btn btn-sm btn-outline-secondary"
                        title={t('admin.resetPassword')}
                        onClick={() => setConfirm({ show: true, type: 'reset', user: u })}>
                        <i className="bi bi-key"></i>
                      </button>
                      <button
                        className="btn btn-sm btn-outline-danger"
                        title={t('admin.deleteUser')}
                        onClick={() => setConfirm({ show: true, type: 'delete', user: u })}>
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
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h6 className="modal-title fw-semibold">{editUser ? t('admin.editUser') : t('admin.createUser')}</h6>
                <button className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">{t('admin.fullName')}</label>
                    <input type="text" className="form-control" value={form.full_name}
                      onChange={e => setForm({ ...form, full_name: e.target.value })} required />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">{t('common.username')}</label>
                    <input type="text" className="form-control" value={form.username}
                      onChange={e => setForm({ ...form, username: e.target.value })}
                      required />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">{t('common.email')}</label>
                    <input type="email" className="form-control" value={form.email}
                      onChange={e => setForm({ ...form, email: e.target.value })} />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">{t('admin.roleLabel')}</label>
                    <select className="form-select" value={form.role}
                      onChange={e => setForm({ ...form, role: e.target.value, department_ids: [] })}>
                      {ROLES.map(r => <option key={r} value={r}>{t(`admin.roleLabels.${r}`, { defaultValue: r })}</option>)}
                    </select>
                  </div>

                  {/* Department checkboxes — only for faculty_officer */}
                  {form.role === 'faculty_officer' && (
                    <div className="mb-3">
                      <label className="form-label fw-semibold">
                        {t('admin.assignedDepartments')}
                        <span className="text-muted fw-normal small ms-1">
                          ({form.department_ids.length} {t('common.total').toLowerCase()})
                        </span>
                      </label>
                      <div style={{ maxHeight: 200, overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: 8, padding: '0.5rem 0.75rem' }}>
                        {departments.length === 0 ? (
                          <div className="text-muted small">{t('admin.noDepartmentsFound')}</div>
                        ) : departments.map(d => (
                          <div className="form-check" key={d.id}>
                            <input
                              className="form-check-input"
                              type="checkbox"
                              id={`dept-${d.id}`}
                              checked={form.department_ids.includes(d.id)}
                              onChange={e => {
                                const ids = e.target.checked
                                  ? [...form.department_ids, d.id]
                                  : form.department_ids.filter(id => id !== d.id);
                                setForm({ ...form, department_ids: ids });
                              }}
                            />
                            <label className="form-check-label small" htmlFor={`dept-${d.id}`}>
                              <span className="badge bg-light text-dark border me-1" style={{ fontSize: '0.65rem' }}>{d.code}</span>
                              {d.name}
                            </label>
                          </div>
                        ))}
                      </div>
                      {form.department_ids.length === 0 && (
                        <div className="text-warning small mt-1">
                          <i className="bi bi-exclamation-triangle me-1"></i>
                          {t('admin.noDepartmentsAssigned')}
                        </div>
                      )}
                    </div>
                  )}
                  {!editUser && (
                    <div className="mb-3">
                      <label className="form-label">{t('common.password')} <span className="text-muted small">(default: BDU@1234)</span></label>
                      <div className="input-group">
                        <input type={showPassword ? 'text' : 'password'} className="form-control" value={form.password}
                          onChange={e => setForm({ ...form, password: e.target.value })}
                          placeholder={t('profile.atLeast6Chars')} />
                        <button type="button" className="input-group-text bg-light"
                          onClick={() => setShowPassword(!showPassword)}>
                          <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'} text-muted`}></i>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowModal(false)}>{t('common.cancel')}</button>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
                    {submitting && <span className="spinner-border spinner-border-sm me-1"></span>}
                    {editUser ? t('common.update') : t('common.create')}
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
              <div className={`modal-header border-0 pb-0 ${confirm.type === 'delete' ? 'text-danger' : 'text-warning'}`}>
                <div className="d-flex align-items-center gap-2">
                  <div style={{
                    width: 40, height: 40, borderRadius: 10,
                    background: confirm.type === 'delete' ? '#fee2e2' : confirm.type === 'toggle' ? (confirm.user?.is_active ? '#fef3c7' : '#d1fae5') : '#fef3c7',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem'
                  }}>
                    <i className={`bi ${
                      confirm.type === 'delete' ? 'bi-trash text-danger'
                      : confirm.type === 'toggle' ? (confirm.user?.is_active ? 'bi-person-dash text-warning' : 'bi-person-check text-success')
                      : 'bi-key text-warning'
                    }`}></i>
                  </div>
                  <h6 className="modal-title fw-bold mb-0">
                    {confirm.type === 'delete' ? t('admin.deleteUser')
                      : confirm.type === 'toggle' ? (confirm.user?.is_active ? t('admin.deactivate') : t('admin.activate'))
                      : t('admin.resetPassword')}
                  </h6>
                </div>
              </div>
              <div className="modal-body pt-2">
                {confirm.type === 'delete' ? (
                  <p className="text-muted small mb-0">
                    {t('common.areYouSure')} <strong>{confirm.user?.full_name}</strong>?
                    <br /><span className="text-danger">{t('common.thisActionCannotBeUndone')}</span>
                  </p>
                ) : confirm.type === 'toggle' ? (
                  <p className="text-muted small mb-0">
                    {confirm.user?.is_active ? t('admin.deactivate') : t('admin.activate')} <strong>{confirm.user?.full_name}</strong>?
                  </p>
                ) : (
                  <p className="text-muted small mb-0">
                    {t('admin.resetPassword')} — <strong>{confirm.user?.full_name}</strong>?
                    <br />{t('common.password')}: <code className="text-dark">BDU@1234</code>
                  </p>
                )}
              </div>
              <div className="modal-footer border-0 pt-0">
                <button className="btn btn-sm btn-outline-secondary"
                  onClick={() => setConfirm({ show: false, type: '', user: null })}>
                  {t('common.cancel')}
                </button>
                <button
                  className={`btn btn-sm ${
                    confirm.type === 'delete' ? 'btn-danger'
                    : confirm.type === 'toggle' ? (confirm.user?.is_active ? 'btn-warning text-white' : 'btn-success')
                    : 'btn-warning text-white'
                  }`}
                  onClick={handleConfirmAction}>
                  <i className={`bi ${
                    confirm.type === 'delete' ? 'bi-trash'
                    : confirm.type === 'toggle' ? (confirm.user?.is_active ? 'bi-person-dash' : 'bi-person-check')
                    : 'bi-key'
                  } me-1`}></i>
                  {confirm.type === 'delete' ? t('common.delete')
                    : confirm.type === 'toggle' ? (confirm.user?.is_active ? t('admin.deactivate') : t('admin.activate'))
                    : t('common.reset')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}

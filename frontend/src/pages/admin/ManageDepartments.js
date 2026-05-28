import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import { departmentAPI } from '../../services/api';
import { toast } from 'react-toastify';
import { useTranslation } from 'react-i18next';

const emptyForm = { name: '', code: '' };

export default function ManageDepartments() {
  const { t } = useTranslation();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editDept, setEditDept] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const fetchDepartments = () => {
    setLoading(true);
    departmentAPI.getAll()
      .then(res => setDepartments(res.data.departments))
      .catch(() => toast.error(t('common.failedToLoad')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchDepartments(); }, []);

  const filtered = departments.filter(d =>
    d.name.toLowerCase().includes(search.toLowerCase()) ||
    d.code.toLowerCase().includes(search.toLowerCase())
  );

  const openCreate = () => { setEditDept(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (d) => { setEditDept(d); setForm({ name: d.name, code: d.code }); setShowModal(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editDept) {
        await departmentAPI.update(editDept.id, form);
        toast.success(t('admin.departmentUpdated'));
      } else {
        await departmentAPI.create(form);
        toast.success(t('admin.departmentCreated'));
      }
      setShowModal(false);
      fetchDepartments();
    } catch (err) {
      toast.error(err.response?.data?.message || t('common.error'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await departmentAPI.delete(deleteConfirm.id);
      toast.success(t('admin.departmentDeleted'));
      setDeleteConfirm(null);
      fetchDepartments();
    } catch (err) {
      toast.error(err.response?.data?.message || t('common.error'));
      setDeleteConfirm(null);
    }
  };

  return (
    <Layout title={t('admin.manageDepartments')}>
      <div className="table-card">
        <div className="table-header">
          <h6>{t('nav.departments')} ({filtered.length})</h6>
          <div className="d-flex gap-2">
            <input type="text" className="form-control form-control-sm" style={{ width: 220 }}
              placeholder={t('common.search') + '...'} value={search}
              onChange={e => setSearch(e.target.value)} />
            <button className="btn btn-primary btn-sm" onClick={openCreate}>
              <i className="bi bi-plus-lg me-1"></i>{t('admin.addDepartment')}
            </button>
          </div>
        </div>

        <div className="table-responsive">
          <table className="table mb-0">
            <thead>
              <tr>
                <th>#</th>
                <th>{t('admin.departmentName')}</th>
                <th>{t('admin.departmentCode')}</th>
                <th>{t('common.date')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="text-center py-4">
                  <div className="spinner-border spinner-border-sm text-primary"></div>
                </td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={5}>
                  <div className="empty-state"><i className="bi bi-building"></i>{t('admin.noDepartmentsFound')}</div>
                </td></tr>
              ) : filtered.map((d, i) => (
                <tr key={d.id}>
                  <td className="text-muted small">{i + 1}</td>
                  <td className="fw-semibold">{d.name}</td>
                  <td><span className="badge bg-light text-dark border fw-semibold">{d.code}</span></td>
                  <td className="text-muted small">
                    {d.created_at ? new Date(d.created_at).toLocaleDateString() : '—'}
                  </td>
                  <td>
                    <button className="btn btn-sm btn-outline-primary me-1" onClick={() => openEdit(d)}>
                      <i className="bi bi-pencil"></i>
                    </button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => setDeleteConfirm(d)}>
                      <i className="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h6 className="modal-title fw-semibold">
                  {editDept ? t('admin.editDepartment') : t('admin.createDepartment')}
                </h6>
                <button className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">{t('admin.departmentName')} <span className="text-danger">*</span></label>
                    <input type="text" className="form-control" value={form.name}
                      onChange={e => setForm({ ...form, name: e.target.value })}
                      placeholder={t('admin.departmentNamePlaceholder')} required />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">{t('admin.departmentCode')} <span className="text-danger">*</span></label>
                    <input type="text" className="form-control" value={form.code}
                      onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })}
                      placeholder={t('admin.departmentCodePlaceholder')} maxLength={20} required />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary btn-sm"
                    onClick={() => setShowModal(false)}>{t('common.cancel')}</button>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
                    {submitting && <span className="spinner-border spinner-border-sm me-1"></span>}
                    {editDept ? t('common.update') : t('common.create')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteConfirm && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-sm">
            <div className="modal-content">
              <div className="modal-header border-0 pb-0">
                <div className="d-flex align-items-center gap-2">
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>
                    <i className="bi bi-trash text-danger"></i>
                  </div>
                  <h6 className="modal-title fw-bold mb-0">{t('admin.deleteDepartment')}</h6>
                </div>
              </div>
              <div className="modal-body pt-2">
                <p className="text-muted small mb-0">
                  {t('common.areYouSure')} <strong>{deleteConfirm.name}</strong> (<code>{deleteConfirm.code}</code>)?
                  <br /><span className="text-danger">{t('common.thisActionCannotBeUndone')}</span>
                </p>
              </div>
              <div className="modal-footer border-0 pt-0">
                <button className="btn btn-sm btn-outline-secondary" onClick={() => setDeleteConfirm(null)}>{t('common.cancel')}</button>
                <button className="btn btn-sm btn-danger" onClick={handleDelete}>
                  <i className="bi bi-trash me-1"></i>{t('common.delete')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}

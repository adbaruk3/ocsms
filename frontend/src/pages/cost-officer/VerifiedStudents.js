import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import { costAPI } from '../../services/api';
import { toast } from 'react-toastify';
import { useTranslation } from 'react-i18next';

export default function VerifiedStudents() {
  const { t } = useTranslation();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterPayment, setFilterPayment] = useState('');
  const [departments, setDepartments] = useState([]);

  // Edit modal state
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({ education_fee: '', food_fee: '', dormitory_fee: '', exit_exam_fee: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    costAPI.getDepartments().then(res => setDepartments(res.data.departments)).catch(() => {});
  }, []);

  const fetchVerifiedStudents = () => {
    setLoading(true);
    costAPI.getAssignedCosts()
      .then(res => setStudents(res.data.costs || []))
      .catch(() => toast.error(t('costOfficer.failedToLoadVerified')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchVerifiedStudents(); }, []);

  const filtered = students.filter(student => {
    const q = search.toLowerCase();
    const matchSearch = !q || student.full_name?.toLowerCase().includes(q) || student.student_number?.toLowerCase().includes(q);
    const matchDept = !filterDept || student.department === filterDept;
    const matchPayment = !filterPayment
      || (filterPayment === 'paid' && !!student.payment_id)
      || (filterPayment === 'unpaid' && !student.payment_id);
    return matchSearch && matchDept && matchPayment;
  });

  const openEdit = (student) => {
    setEditing(student);
    setEditForm({
      education_fee: String(student.education_fee || ''),
      food_fee: String(student.food_fee || ''),
      dormitory_fee: String(student.dormitory_fee || ''),
      exit_exam_fee: String(student.exit_exam_fee || '500'),
    });
  };

  const editTotal = (parseFloat(editForm.education_fee) || 0) +
    (parseFloat(editForm.food_fee) || 0) +
    (parseFloat(editForm.dormitory_fee) || 0) +
    (parseFloat(editForm.exit_exam_fee) || 0);

  const handleSave = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await costAPI.updateCost(editing.id, {
        education_fee: parseFloat(editForm.education_fee) || 0,
        food_fee: parseFloat(editForm.food_fee) || 0,
        dormitory_fee: parseFloat(editForm.dormitory_fee) || 0,
        exit_exam_fee: parseFloat(editForm.exit_exam_fee) || 500,
      });
      toast.success(t('costOfficer.costUpdated'));
      setEditing(null);
      fetchVerifiedStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || t('costOfficer.costUpdateFailed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Layout title={t('costOfficer.verifiedStudents')}>

      {/* Stats */}
      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="stat-card">
            <div className="d-flex align-items-center gap-3">
              <div className="stat-icon" style={{ background: '#d1fae5' }}>
                <i className="bi bi-check-circle" style={{ color: '#059669' }}></i>
              </div>
              <div>
                <div className="stat-label">{t('costOfficer.totalVerifiedStudents')}</div>
                <div className="stat-value">{loading ? '...' : students.length}</div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="stat-card">
            <div className="d-flex align-items-center gap-3">
              <div className="stat-icon" style={{ background: '#dbeafe' }}>
                <i className="bi bi-cash-stack" style={{ color: '#1e40af' }}></i>
              </div>
              <div>
                <div className="stat-label">{t('costOfficer.totalCostAssigned')}</div>
                <div className="stat-value">
                  {loading ? '...' : students.reduce((sum, s) => sum + parseFloat(s.total_cost || 0), 0).toLocaleString()} ETB
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="stat-card">
            <div className="d-flex align-items-center gap-3">
              <div className="stat-icon" style={{ background: '#ede9fe' }}>
                <i className="bi bi-building" style={{ color: '#7c3aed' }}></i>
              </div>
              <div>
                <div className="stat-label">{t('nav.departments')}</div>
                <div className="stat-value">{loading ? '...' : new Set(students.map(s => s.department)).size}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="table-card">
        <div className="table-header">
          <h6>{t('costOfficer.verifiedStudentsWithCosts')}</h6>
          <div className="d-flex gap-2 align-items-center flex-wrap">
            <input type="text" className="form-control form-control-sm" style={{ width: 200 }}
              placeholder={t('costOfficer.searchNameId')} value={search}
              onChange={e => setSearch(e.target.value)} />
            <select className="form-select form-select-sm" style={{ width: 180 }}
              value={filterDept} onChange={e => setFilterDept(e.target.value)}>
              <option value="">{t('common.allDepartments')}</option>
              {[...new Set(students.map(s => s.department))].filter(Boolean).sort().map(dept => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
            <select className="form-select form-select-sm" style={{ width: 150 }}
              value={filterPayment} onChange={e => setFilterPayment(e.target.value)}>
              <option value="">{t('costOfficer.allPaymentStatuses')}</option>
              <option value="paid">{t('common.paid')}</option>
              <option value="unpaid">{t('common.unpaid')}</option>
            </select>
            {(search || filterDept || filterPayment) && (
              <button className="btn btn-sm btn-outline-secondary"
                onClick={() => { setSearch(''); setFilterDept(''); setFilterPayment(''); }}>
                <i className="bi bi-x-circle me-1"></i>{t('common.clear')}
              </button>
            )}
          </div>
        </div>

        <div className="table-responsive">
          <table className="table mb-0">
            <thead>
              <tr>
                <th>{t('common.student')}</th>
                <th>{t('common.department')}</th>
                <th className="text-end">{t('costOfficer.educationFeeLabel')}</th>
                <th className="text-end">{t('costOfficer.foodFeeLabel')}</th>
                <th className="text-end">{t('costOfficer.dormitoryFeeLabel')}</th>
                <th className="text-end">{t('costOfficer.exitExamFeeLabel')}</th>
                <th className="text-end">{t('costOfficer.totalCost')}</th>
                <th className="text-center">{t('costOfficer.paymentStatus')}</th>
                <th className="text-center">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} className="text-center py-4"><div className="spinner-border spinner-border-sm text-primary"></div></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={9}><div className="empty-state"><i className="bi bi-inbox"></i>{search || filterDept || filterPayment ? t('costOfficer.noMatchingStudents') : t('costOfficer.noVerifiedStudents')}</div></td></tr>
              ) : filtered.map(student => (
                <tr key={student.id}>
                  <td>
                    <div className="d-flex align-items-center gap-2">
                      <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#d1fae5', color: '#059669', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <i className="bi bi-check-circle-fill"></i>
                      </div>
                      <div>
                        <div className="fw-semibold">{student.full_name}</div>
                        <div className="text-muted small">{student.student_number}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="badge bg-light text-dark border">
                      <i className="bi bi-building me-1"></i>{student.department}
                    </span>
                  </td>
                  <td className="text-end">{parseFloat(student.education_fee || 0).toLocaleString()} ETB</td>
                  <td className="text-end">{parseFloat(student.food_fee || 0).toLocaleString()} ETB</td>
                  <td className="text-end">{parseFloat(student.dormitory_fee || 0).toLocaleString()} ETB</td>
                  <td className="text-end">{parseFloat(student.exit_exam_fee || 0).toLocaleString()} ETB</td>
                  <td className="text-end">
                    <span className="fw-bold text-primary">{parseFloat(student.total_cost || 0).toLocaleString()} ETB</span>
                  </td>
                  <td className="text-center">
                    {student.payment_id
                      ? <span className="status-badge badge-paid"><i className="bi bi-check-circle-fill me-1"></i>{t('common.paid')}</span>
                      : <span className="status-badge badge-pending"><i className="bi bi-clock me-1"></i>{t('common.unpaid')}</span>
                    }
                  </td>
                  <td className="text-center">
                    {!student.payment_id && (
                      <button className="btn btn-sm btn-outline-warning"
                        onClick={() => openEdit(student)}
                        data-bs-toggle="modal" data-bs-target="#editCostModal">
                        <i className="bi bi-pencil me-1"></i>{t('common.edit')}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Cost Modal */}
      <div className="modal fade" id="editCostModal" tabIndex="-1">
        <div className="modal-dialog">
          <div className="modal-content">
            <div className="modal-header">
              <h6 className="modal-title fw-semibold">
                <i className="bi bi-pencil-square me-2 text-warning"></i>
                {t('costOfficer.editAssignedCost')} — {editing?.full_name}
              </h6>
              <button type="button" className="btn-close" data-bs-dismiss="modal"
                onClick={() => setEditing(null)}></button>
            </div>
            <div className="modal-body">
              {editing && (
                <>
                  <div className="mb-3 p-2 rounded" style={{ background: '#f7fafc', fontSize: '0.82rem' }}>
                    <span className="text-muted">{t('common.student')}: </span><strong>{editing.full_name}</strong>
                    <span className="text-muted ms-3">{t('common.department')}: </span><strong>{editing.department}</strong>
                  </div>
                  {[
                    { key: 'education_fee',  label: t('costOfficer.educationFeeLabel') },
                    { key: 'food_fee',       label: t('costOfficer.foodFeeLabel') },
                    { key: 'dormitory_fee',  label: t('costOfficer.dormitoryFeeLabel') },
                    { key: 'exit_exam_fee',  label: t('costOfficer.exitExamFeeLabel') },
                  ].map(({ key, label }) => (
                    <div className="mb-3" key={key}>
                      <label className="form-label">{label}</label>
                      <input type="number" className="form-control" min="0" step="0.01"
                        value={editForm[key]}
                        onChange={e => setEditForm({ ...editForm, [key]: e.target.value })} />
                    </div>
                  ))}
                  <div className="p-3 rounded" style={{ background: '#f0f4f8' }}>
                    <div className="d-flex justify-content-between fw-bold">
                      <span>{t('costOfficer.newTotal')}</span>
                      <span className="text-primary">{editTotal.toLocaleString()} ETB</span>
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary btn-sm" data-bs-dismiss="modal"
                onClick={() => setEditing(null)}>{t('common.cancel')}</button>
              <button className="btn btn-primary btn-sm" onClick={handleSave}
                disabled={saving} data-bs-dismiss={!saving ? 'modal' : undefined}>
                {saving && <span className="spinner-border spinner-border-sm me-1"></span>}
                <i className="bi bi-check-circle me-1"></i>{t('costOfficer.saveChanges')}
              </button>
            </div>
          </div>
        </div>
      </div>

    </Layout>
  );
}

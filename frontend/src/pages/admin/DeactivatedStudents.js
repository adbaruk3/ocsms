import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import Pagination from '../../components/Common/Pagination';
import { adminAPI } from '../../services/api';
import { toast } from 'react-toastify';
import { useTranslation } from 'react-i18next';

export default function DeactivatedStudents() {
  const { t } = useTranslation();
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [reactivating, setReactivating] = useState(null);

  const fetchStudents = () => {
    setLoading(true);
    adminAPI.getDeactivatedStudents({ search, page, limit: 20 })
      .then(res => {
        setStudents(res.data.students);
        setPagination(res.data.pagination);
      })
      .catch(() => toast.error(t('admin.failedToLoadDeactivated')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchStudents(); }, [search, page]); // eslint-disable-line

  const handleReactivate = async (s) => {
    if (!window.confirm(t('admin.confirmReactivate', { name: s.full_name }))) return;
    setReactivating(s.id);
    try {
      await adminAPI.reactivateStudent(s.id);
      toast.success(t('admin.studentReactivated'));
      fetchStudents();
      if (selected?.id === s.id) setSelected(null);
    } catch (err) {
      toast.error(err.response?.data?.message || t('common.error'));
    } finally {
      setReactivating(null);
    }
  };

  return (
    <Layout title={t('admin.deactivatedStudents')}>
      {/* Info banner */}
      <div className="alert mb-3" style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderLeft: '4px solid #2563eb' }}>
        <div className="d-flex align-items-start gap-2">
          <i className="bi bi-mortarboard-fill mt-1" style={{ color: '#2563eb' }}></i>
          <div>
            <strong style={{ fontSize: '0.85rem', color: '#1e40af' }}>{t('admin.deactivatedStudentsInfo')}</strong>
            <div style={{ fontSize: '0.8rem', color: '#1e3a8a' }}>{t('admin.deactivatedStudentsDesc')}</div>
          </div>
        </div>
      </div>

      <div className="table-card">
        <div className="table-header">
          <h6>{t('admin.deactivatedStudents')} ({pagination?.total || 0})</h6>
          <input
            type="text"
            className="form-control form-control-sm"
            style={{ width: 220 }}
            placeholder={t('common.search') + '...'}
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
          />
        </div>

        <div className="table-responsive">
          <table className="table mb-0">
            <thead>
              <tr>
                <th>{t('common.student')}</th>
                <th>{t('common.department')}</th>
                <th>{t('common.payment')}</th>
                <th>{t('alumni.givenDate')}</th>
                <th>{t('alumni.givenReports')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="text-center py-4">
                  <div className="spinner-border spinner-border-sm text-primary"></div>
                </td></tr>
              ) : students.length === 0 ? (
                <tr><td colSpan={6}>
                  <div className="empty-state">
                    <i className="bi bi-mortarboard"></i>
                    {t('admin.noDeactivatedStudents')}
                  </div>
                </td></tr>
              ) : students.map(s => (
                <tr key={s.id}>
                  <td>
                    <div className="fw-semibold">{s.full_name}</div>
                    <div className="text-muted small">{s.student_id}</div>
                  </td>
                  <td>{s.department_name || '—'}</td>
                  <td>
                    {s.amount_paid
                      ? <span className="status-badge badge-paid">
                          {Number(s.amount_paid).toLocaleString()} ETB
                        </span>
                      : <span className="text-muted small">—</span>}
                  </td>
                  <td>
                    {s.given_at
                      ? <span className="small">{new Date(s.given_at).toLocaleDateString()}</span>
                      : <span className="text-muted small">—</span>}
                  </td>
                  <td>
                    {s.grade_report_status === 'GIVEN'
                      ? <span className="status-badge badge-verified">{t('alumni.reportGiven')}</span>
                      : <span className="status-badge badge-rejected">{t('alumni.reportNotGiven')}</span>}
                  </td>
                  <td>
                    <div className="d-flex gap-1">
                      <button
                        className="btn btn-sm btn-outline-primary"
                        title={t('common.view')}
                        onClick={() => setSelected(s)}
                      >
                        <i className="bi bi-eye"></i>
                      </button>
                      <button
                        className="btn btn-sm btn-outline-success"
                        title={t('admin.reactivate')}
                        disabled={reactivating === s.id}
                        onClick={() => handleReactivate(s)}
                      >
                        {reactivating === s.id
                          ? <span className="spinner-border spinner-border-sm"></span>
                          : <i className="bi bi-person-check"></i>}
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

      {/* Detail Modal */}
      {selected && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h6 className="modal-title fw-semibold">
                  <i className="bi bi-mortarboard me-2 text-primary"></i>
                  {selected.full_name}
                </h6>
                <button className="btn-close" onClick={() => setSelected(null)}></button>
              </div>
              <div className="modal-body">
                {/* Deactivation notice */}
                <div className="alert mb-3" style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderLeft: '4px solid #2563eb', fontSize: '0.82rem' }}>
                  <i className="bi bi-info-circle me-2" style={{ color: '#2563eb' }}></i>
                  <span style={{ color: '#1e3a8a' }}>{t('admin.deactivatedStudentNotice')}</span>
                </div>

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
                  <div className="col-md-4">
                    <div className="p-3 rounded text-center" style={{ background: '#f7fafc', border: '1px solid #e2e8f0' }}>
                      <div className="text-muted small mb-1">{t('common.payment')}</div>
                      {selected.amount_paid
                        ? <><span className="status-badge badge-paid">{t('common.paid')}</span>
                            <div className="small text-muted mt-1">{Number(selected.amount_paid).toLocaleString()} ETB</div>
                          </>
                        : <span className="text-muted small">{t('common.unpaid')}</span>}
                    </div>
                  </div>
                  <div className="col-md-4">
                    <div className="p-3 rounded text-center" style={{ background: '#f7fafc', border: '1px solid #e2e8f0' }}>
                      <div className="text-muted small mb-1">{t('common.gradeReport')}</div>
                      {selected.grade_report_status === 'GIVEN'
                        ? <><span className="status-badge badge-verified">{t('alumni.reportGiven')}</span>
                            {selected.given_at && <div className="small text-muted mt-1">{new Date(selected.given_at).toLocaleDateString()}</div>}
                          </>
                        : <span className="status-badge badge-rejected">{t('alumni.reportNotGiven')}</span>}
                    </div>
                  </div>
                  <div className="col-md-4">
                    <div className="p-3 rounded text-center" style={{ background: '#f7fafc', border: '1px solid #e2e8f0' }}>
                      <div className="text-muted small mb-1">{t('common.status')}</div>
                      <span className="status-badge badge-rejected">{t('common.inactive')}</span>
                      <div className="small text-muted mt-1">{t('admin.deactivatedAfterGradeReport')}</div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  className="btn btn-sm btn-outline-success"
                  disabled={reactivating === selected.id}
                  onClick={() => handleReactivate(selected)}
                >
                  {reactivating === selected.id
                    ? <><span className="spinner-border spinner-border-sm me-1"></span>{t('common.updating')}</>
                    : <><i className="bi bi-person-check me-1"></i>{t('admin.reactivate')}</>}
                </button>
                <button className="btn btn-sm btn-secondary" onClick={() => setSelected(null)}>
                  {t('common.close')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}

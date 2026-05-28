import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import Pagination from '../../components/Common/Pagination';
import StatusBadge from '../../components/Common/StatusBadge';
import { registrarAPI, departmentAPI } from '../../services/api';
import { toast } from 'react-toastify';
import { useTranslation } from 'react-i18next';

export default function AssignedStudents() {
  const { t } = useTranslation();
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const fetchDepartments = () => {
    departmentAPI.getAssigned()
      .then(res => {
        setDepartments(res.data.departments || []);
      })
      .catch(() => {
        setDepartments([]);
      });
  };

  const fetchStudents = () => {
    setLoading(true);
    registrarAPI.getStudents({
      search,
      department: filterDept || undefined,
      status: statusFilter || undefined,
      page,
      limit: 15
    })
      .then(res => {
        setStudents(res.data.students);
        setPagination(res.data.pagination);
      })
      .catch(() => toast.error(t('common.failedToLoad')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDepartments();
  }, []); // eslint-disable-line

  useEffect(() => { fetchStudents(); }, [search, filterDept, statusFilter, page]); // eslint-disable-line

  const totalStudents = pagination?.total || 0;

  return (
    <Layout title={t('nav.studentsNav')}>
      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="stat-card">
            <div className="d-flex align-items-center gap-3">
              <div className="stat-icon" style={{ background: '#dbeafe' }}>
                <i className="bi bi-people" style={{ color: '#1e40af' }}></i>
              </div>
              <div>
                <div className="stat-label">{t('registrar.totalStudents')}</div>
                <div className="stat-value">{loading ? '...' : totalStudents}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="table-card">
        <div className="table-header">
          <h6>{t('common.students')}</h6>
          <div className="d-flex gap-2 flex-wrap align-items-center">
            <input
              type="text"
              className="form-control form-control-sm"
              style={{ width: 240 }}
              placeholder={t('common.search')}
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
            />
            <select
              className="form-select form-select-sm"
              style={{ width: 220 }}
              value={filterDept}
              onChange={e => { setFilterDept(e.target.value); setPage(1); }}
            >
              <option value="">{t('common.allDepartments')}</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>{dept.name}</option>
              ))}
            </select>
            <select
              className="form-select form-select-sm"
              style={{ width: 180 }}
              value={statusFilter}
              onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
            >
              <option value="">{t('common.status')}</option>
              <option value="PENDING">{t('common.pending')}</option>
              <option value="APPROVED">{t('common.approved')}</option>
            </select>
          </div>
        </div>

        <div className="table-responsive">
          <table className="table mb-0">
            <thead>
              <tr>
                <th>{t('common.student')}</th>
                <th>{t('common.department')}</th>
                <th>{t('common.status')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={3} className="text-center py-4">
                    <div className="spinner-border spinner-border-sm text-primary"></div>
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={3}>
                    <div className="empty-state">
                      <i className="bi bi-people"></i>{t('common.noData')}
                    </div>
                  </td>
                </tr>
              ) : (
                students.map((student) => (
                  <tr key={student.id}>
                    <td>
                      <div className="fw-semibold">{student.full_name}</div>
                      <div className="text-muted small">{student.student_id}</div>
                    </td>
                    <td>{student.department_name}</td>
                    <td>
                      {student.agreement_status
                        ? <StatusBadge status={student.agreement_status} />
                        : <span className="text-muted small">—</span>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>
    </Layout>
  );
}

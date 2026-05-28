import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import StatusBadge from '../../components/Common/StatusBadge';
import { alumniAPI } from '../../services/api';
import { toast } from 'react-toastify';
import { useTranslation } from 'react-i18next';

export default function PaidStudents() {
  const { t } = useTranslation();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter] = useState('PENDING');
  const [processing, setProcessing] = useState(null);

  const fetchStudents = () => {
    setLoading(true);
    alumniAPI.getPaidStudents({ search, status: statusFilter || undefined })
      .then(res => setStudents(res.data.students))
      .catch(() => toast.error(t('alumni.failedToLoad')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchStudents(); }, [search, statusFilter]); // eslint-disable-line

  const handleMarkGiven = async (studentId) => {
    setProcessing(studentId);
    try {
      await alumniAPI.markGradeReportGiven(studentId, {});
      toast.success(t('alumni.gradeReportGiven'));
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || t('alumni.gradeReportFailed'));
    } finally {
      setProcessing(null);
    }
  };

  return (
    <Layout title={t('alumni.paidStudents')}>
      <div className="table-card">
        <div className="table-header">
          <h6>{t('common.gradeReport')}</h6>
          <div className="d-flex gap-2 align-items-center flex-wrap">
            <input type="text" className="form-control form-control-sm" style={{ width: 220 }}
              placeholder={t('alumni.searchPlaceholder')} value={search}
              onChange={e => setSearch(e.target.value)} />
          </div>
        </div>
        <div className="table-responsive">
          <table className="table mb-0">
            <thead>
              <tr>
                <th>{t('common.student')}</th>
                <th>{t('common.department')}</th>
                <th>{t('alumni.paidOn')}</th>
                <th>{t('common.status')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="text-center py-4"><div className="spinner-border spinner-border-sm text-primary"></div></td></tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <div className="empty-state">
                      <i className="bi bi-inbox"></i>
                      {t('alumni.noPaidStudents')}
                    </div>
                  </td>
                </tr>
              ) : students.map(s => (
                <tr key={s.student_id}>
                  <td>
                    <div className="fw-semibold">{s.full_name}</div>
                    <div className="text-muted small">{s.student_number}</div>
                  </td>
                  <td>{s.department}</td>
                  <td>{new Date(s.payment_date).toLocaleDateString()}</td>
                  <td><StatusBadge status={s.status} /></td>
                  <td>
                    {s.status === 'PENDING' ? (
                      <button className="btn btn-sm btn-success"
                        onClick={() => handleMarkGiven(s.student_id)}
                        disabled={processing === s.student_id}>
                        {processing === s.student_id
                          ? <span className="spinner-border spinner-border-sm me-1"></span>
                          : <i className="bi bi-mortarboard me-1"></i>}
                        {t('alumni.markAsGiven')}
                      </button>
                    ) : (
                      <span className="text-muted small">
                        {s.given_at ? new Date(s.given_at).toLocaleDateString() : t('alumni.reportGiven')}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}

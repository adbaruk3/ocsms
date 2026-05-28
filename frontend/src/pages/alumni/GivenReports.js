import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import { alumniAPI } from '../../services/api';
import { toast } from 'react-toastify';
import { useTranslation } from 'react-i18next';

export default function GivenReports() {
  const { t } = useTranslation();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    setLoading(true);
    alumniAPI.getGivenReports({ search })
      .then(res => setReports(res.data.reports))
      .catch(() => toast.error(t('alumni.failedToLoad')))
      .finally(() => setLoading(false));
  }, [search, t]);

  return (
    <Layout title={t('alumni.givenReports')}>
      <div className="table-card">
        <div className="table-header">
          <h6>{t('alumni.givenReports')}</h6>
          <input type="text" className="form-control form-control-sm" style={{ width: 220 }}
            placeholder={t('alumni.searchPlaceholder')} value={search}
            onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="table-responsive">
          <table className="table mb-0">
            <thead>
              <tr>
                <th>{t('common.student')}</th>
                <th>{t('common.department')}</th>
                <th>{t('alumni.givenDate')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={3} className="text-center py-4"><div className="spinner-border spinner-border-sm text-primary"></div></td></tr>
              ) : reports.length === 0 ? (
                <tr><td colSpan={3}><div className="empty-state"><i className="bi bi-mortarboard"></i>{t('alumni.noGivenReports')}</div></td></tr>
              ) : reports.map(r => (
                <tr key={r.id}>
                  <td>
                    <div className="fw-semibold">{r.full_name}</div>
                    <div className="text-muted small">{r.student_number}</div>
                  </td>
                  <td>{r.department}</td>
                  <td>{r.given_at ? new Date(r.given_at).toLocaleDateString() : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}

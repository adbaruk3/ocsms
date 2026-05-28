import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import { registrarAPI } from '../../services/api';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function RegistrarDashboard() {
  const { t } = useTranslation();
  const [recentStudents, setRecentStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      registrarAPI.getStudents({ limit: 5, page: 1 }),
    ]).then(([recent]) => {
      setRecentStudents(recent.data.students || []);
    }).catch(() => {})
      .finally(() => setLoading(false));
  }, []);


  return (
    <Layout title={t('registrar.dashboard')}>

      <div className="row g-3">
        {/* Recent Students */}
        <div className="col-lg-8">
          <div className="table-card">
            <div className="table-header">
              <h6>{t('registrar.recentStudents')}</h6>
              <Link to="/registrar/students" className="btn btn-sm btn-outline-primary">
                <i className="bi bi-people me-1"></i>{t('common.view')}
              </Link>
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
                    <tr><td colSpan={3} className="text-center py-3"><div className="spinner-border spinner-border-sm text-primary"></div></td></tr>
                  ) : recentStudents.length === 0 ? (
                    <tr><td colSpan={3} className="text-center text-muted py-3 small">{t('common.noData')}</td></tr>
                  ) : recentStudents.map(s => (
                    <tr key={s.id}>
                      <td>
                        <div className="fw-semibold small">{s.full_name}</div>
                        <div className="text-muted" style={{ fontSize: '0.72rem' }}>{s.student_id}</div>
                      </td>
                      <td className="small">{s.department_name || '—'}</td>
                      <td>
                        <span className={`status-badge ${s.is_active ? 'badge-verified' : 'badge-rejected'}`}>
                          {s.is_active ? t('common.active') : t('common.inactive')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="col-lg-4">
          <div className="form-card h-100">
            <h6 className="fw-semibold mb-3">{t('common.quickActions')}</h6>
            <div className="d-grid gap-2">
              <Link to="/registrar/upload" className="btn btn-primary btn-sm">
                <i className="bi bi-upload me-2"></i>{t('registrar.uploadStudents')}
              </Link>
              <Link to="/registrar/students" className="btn btn-outline-primary btn-sm">
                <i className="bi bi-people me-2"></i>{t('registrar.manageStudents')}
              </Link>
            </div>
          </div>
        </div>
      </div>

    </Layout>
  );
}

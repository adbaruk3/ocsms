import React, { useEffect, useState, useCallback } from 'react';
import Layout from '../../components/Layout/Layout';
import Pagination from '../../components/Common/Pagination';
import { adminAPI } from '../../services/api';
import { toast } from 'react-toastify';
import * as XLSX from 'xlsx';
import { useTranslation } from 'react-i18next';

const ACTION_COLORS = {
  LOGIN:                  { bg: '#d1fae5', color: '#065f46' },
  LOGOUT:                 { bg: '#f1f5f9', color: '#475569' },
  SUBMIT_AGREEMENT:       { bg: '#dbeafe', color: '#1e40af' },
  RESUBMIT_AGREEMENT:     { bg: '#dbeafe', color: '#1e40af' },
  AGREEMENT_VERIFIED:     { bg: '#d1fae5', color: '#065f46' },
  AGREEMENT_REJECTED:     { bg: '#fee2e2', color: '#991b1b' },
  ASSIGN_COST:            { bg: '#fef3c7', color: '#92400e' },
  RECORD_PAYMENT:         { bg: '#d1fae5', color: '#065f46' },
  GRADE_REPORT_GIVEN:     { bg: '#ede9fe', color: '#5b21b6' },
  CREATE_USER:            { bg: '#dbeafe', color: '#1e40af' },
  UPDATE_USER:            { bg: '#fef3c7', color: '#92400e' },
  DELETE_USER:            { bg: '#fee2e2', color: '#991b1b' },
  RESET_PASSWORD:         { bg: '#fef3c7', color: '#92400e' },
  CHANGE_PASSWORD:        { bg: '#fef3c7', color: '#92400e' },
  PASSWORD_RESET_REQUEST: { bg: '#fef3c7', color: '#92400e' },
  CREATE_STUDENT:         { bg: '#dbeafe', color: '#1e40af' },
  UPDATE_STUDENT:         { bg: '#fef3c7', color: '#92400e' },
  UPLOAD_STUDENTS:        { bg: '#dbeafe', color: '#1e40af' },
  CREATE_DEPARTMENT:      { bg: '#dbeafe', color: '#1e40af' },
  UPDATE_DEPARTMENT:      { bg: '#fef3c7', color: '#92400e' },
  DELETE_DEPARTMENT:      { bg: '#fee2e2', color: '#991b1b' },
};

const getActionStyle = (action) =>
  ACTION_COLORS[action] || { bg: '#f1f5f9', color: '#475569' };

export default function ActivityLogs() {
  const { t } = useTranslation();

  const ACTION_GROUPS = [
    { label: t('admin.allActions'), value: '' },
    { label: 'Login / Logout', value: 'LOGIN' },
    { label: t('common.agreements'), value: 'AGREEMENT' },
    { label: t('common.payments'), value: 'PAYMENT' },
    { label: t('common.users'), value: 'USER' },
    { label: t('common.students'), value: 'STUDENT' },
    { label: t('nav.departments'), value: 'DEPARTMENT' },
    { label: t('profile.changePasswordTitle'), value: 'PASSWORD' },
    { label: t('auth.forgotPasswordTitle'), value: 'PASSWORD_RESET_REQUEST' },
  ];

  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const fetchLogs = useCallback(() => {
    setLoading(true);
    adminAPI.getLogs({
      page, limit: 30,
      action: actionFilter || undefined,
      search: search || undefined,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
    })
      .then(res => { setLogs(res.data.logs); setPagination(res.data.pagination); })
      .catch(() => toast.error(t('common.failedToLoad')))
      .finally(() => setLoading(false));
  }, [page, actionFilter, search, dateFrom, dateTo, t]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const resetFilters = () => {
    setSearch(''); setActionFilter(''); setDateFrom(''); setDateTo(''); setPage(1);
  };

  const hasFilters = search || actionFilter || dateFrom || dateTo;

  const exportExcel = async () => {
    try {
      const res = await adminAPI.getLogs({
        page: 1, limit: 10000,
        action: actionFilter || undefined,
        search: search || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      });
      const allLogs = res.data.logs;

      const wb = XLSX.utils.book_new();
      const headers = [t('common.date'), t('common.user'), t('common.username'), t('common.role'), t('admin.action'), t('common.status')];
      const rows = allLogs.map(log => [
        new Date(log.created_at).toLocaleString(),
        log.full_name || 'System',
        log.username || '',
        log.role || '',
        log.action,
        log.description || '',
      ]);

      const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      ws['!cols'] = [{ wch: 22 }, { wch: 25 }, { wch: 18 }, { wch: 18 }, { wch: 22 }, { wch: 40 }];
      XLSX.utils.book_append_sheet(wb, ws, 'Activity Logs');

      const fileName = `OCSMS_ActivityLogs${dateFrom ? '_' + dateFrom : ''}${dateTo ? '_to_' + dateTo : ''}.xlsx`;
      XLSX.writeFile(wb, fileName);
      toast.success(`${t('common.exportExcel')}: ${allLogs.length}`);
    } catch {
      toast.error(t('common.error'));
    }
  };

  return (
    <Layout title={t('admin.activityLogs')}>
      <div className="table-card">
        <div className="table-header">
          <h6>{t('admin.activityLogs')}</h6>
          <button className="btn btn-sm btn-outline-success" onClick={exportExcel}>
            <i className="bi bi-file-earmark-excel me-1"></i>{t('common.exportExcel')}
          </button>
        </div>

        {/* Filter Bar */}
        <div className="px-3 py-2 border-bottom d-flex gap-2 flex-wrap align-items-center"
          style={{ background: '#f7fafc' }}>
          <small className="text-muted fw-semibold me-1">{t('common.filter')}:</small>

          <input type="text" className="form-control form-control-sm" style={{ width: 180 }}
            placeholder={t('common.search') + '...'} value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }} />

          <select className="form-select form-select-sm" style={{ width: 160 }}
            value={actionFilter} onChange={e => { setActionFilter(e.target.value); setPage(1); }}>
            {ACTION_GROUPS.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
          </select>

          <div className="d-flex align-items-center gap-1">
            <small className="text-muted">{t('admin.dateFrom')}:</small>
            <input type="date" className="form-control form-control-sm" style={{ width: 140 }}
              value={dateFrom} onChange={e => { setDateFrom(e.target.value); setPage(1); }} />
          </div>

          <div className="d-flex align-items-center gap-1">
            <small className="text-muted">{t('admin.dateTo')}:</small>
            <input type="date" className="form-control form-control-sm" style={{ width: 140 }}
              value={dateTo} onChange={e => { setDateTo(e.target.value); setPage(1); }} />
          </div>

          {hasFilters && (
            <button className="btn btn-sm btn-outline-secondary" onClick={resetFilters}>
              <i className="bi bi-x-circle me-1"></i>{t('common.clear')}
            </button>
          )}

          {pagination && (
            <span className="text-muted small ms-auto">
              {pagination.total} {t('common.total').toLowerCase()}
            </span>
          )}
        </div>

        <div className="table-responsive">
          <table className="table mb-0">
            <thead>
              <tr>
                <th>{t('common.date')}</th>
                <th>{t('common.user')}</th>
                <th>{t('common.role')}</th>
                <th>{t('admin.action')}</th>
                <th>{t('common.status')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="text-center py-4">
                  <div className="spinner-border spinner-border-sm text-primary"></div>
                </td></tr>
              ) : logs.length === 0 ? (
                <tr><td colSpan={5}>
                  <div className="empty-state"><i className="bi bi-journal"></i>{t('admin.noLogs')}</div>
                </td></tr>
              ) : logs.map(log => {
                const style = getActionStyle(log.action);
                return (
                  <tr key={log.id}>
                    <td className="text-muted small" style={{ whiteSpace: 'nowrap' }}>
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td>
                      <div className="fw-semibold small">{log.full_name || 'System'}</div>
                      <div className="text-muted" style={{ fontSize: '0.72rem' }}>{log.username}</div>
                    </td>
                    <td>
                      <span className="badge bg-light text-dark border" style={{ fontSize: '0.7rem' }}>
                        {log.role?.replace(/_/g, ' ') || '—'}
                      </span>
                    </td>
                    <td>
                      <span style={{
                        background: style.bg, color: style.color,
                        padding: '0.2rem 0.55rem', borderRadius: 20,
                        fontSize: '0.7rem', fontWeight: 700, whiteSpace: 'nowrap'
                      }}>
                        {log.action?.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="text-muted small">{log.description || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>
    </Layout>
  );
}

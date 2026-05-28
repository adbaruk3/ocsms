import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import Pagination from '../../components/Common/Pagination';
import { paymentAPI } from '../../services/api';
import { toast } from 'react-toastify';
import { useTranslation } from 'react-i18next';

export default function PaymentList() {
  const { t } = useTranslation();
  const [payments, setPayments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setLoading(true);
    paymentAPI.getAll({ search, page, limit: 15 })
      .then(res => { setPayments(res.data.payments); setPagination(res.data.pagination); })
      .catch(() => toast.error(t('revenue.failedToLoad')))
      .finally(() => setLoading(false));
  }, [search, page, t]);

  return (
    <Layout title={t('revenue.paymentRecords')}>
      <div className="table-card">
        <div className="table-header">
          <h6>{t('revenue.allPayments')}</h6>
          <input type="text" className="form-control form-control-sm" style={{ width: 220 }}
            placeholder={t('revenue.searchPlaceholder')} value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <div className="table-responsive">
          <table className="table mb-0">
            <thead>
              <tr>
                <th>{t('common.student')}</th>
                <th>{t('common.amount')}</th>
                <th>{t('common.date')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} className="text-center py-4"><div className="spinner-border spinner-border-sm text-primary"></div></td></tr>
              ) : payments.length === 0 ? (
                <tr><td colSpan={4}><div className="empty-state"><i className="bi bi-receipt"></i>{t('common.noData')}</div></td></tr>
              ) : payments.map(p => (
                <tr key={p.id}>
                  <td>
                    <div className="fw-semibold">{p.full_name}</div>
                    <div className="text-muted small">{p.student_number}</div>
                    <div className="text-muted small">{p.department}</div>
                  </td>
                  <td className="fw-bold text-success">{parseFloat(p.amount_paid).toLocaleString()} ETB</td>
                  <td>{new Date(p.payment_date).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>
    </Layout>
  );
}

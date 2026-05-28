import React from 'react';
import { useTranslation } from 'react-i18next';

export default function Pagination({ pagination, onPageChange }) {
  const { t } = useTranslation();
  if (!pagination || pagination.pages <= 1) return null;

  const { page, pages } = pagination;

  return (
    <div className="d-flex align-items-center justify-content-between px-3 py-2 border-top">
      <small className="text-muted">
        {t('common.page')} {page} {t('common.of')} {pages} ({pagination.total} {t('common.total').toLowerCase()})
      </small>
      <nav>
        <ul className="pagination pagination-sm mb-0">
          <li className={`page-item ${page <= 1 ? 'disabled' : ''}`}>
            <button className="page-link" onClick={() => onPageChange(page - 1)}>
              <i className="bi bi-chevron-left"></i>
            </button>
          </li>
          {Array.from({ length: Math.min(pages, 5) }, (_, i) => {
            const p = Math.max(1, Math.min(page - 2, pages - 4)) + i;
            return (
              <li key={p} className={`page-item ${p === page ? 'active' : ''}`}>
                <button className="page-link" onClick={() => onPageChange(p)}>{p}</button>
              </li>
            );
          })}
          <li className={`page-item ${page >= pages ? 'disabled' : ''}`}>
            <button className="page-link" onClick={() => onPageChange(page + 1)}>
              <i className="bi bi-chevron-right"></i>
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}

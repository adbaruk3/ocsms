import React from 'react';
import { useTranslation } from 'react-i18next';
import Sidebar from './Sidebar';
import { useAuth } from '../../context/AuthContext';
import UniversityHeader from '../Common/UniversityHeader';

export default function Layout({ children, title, actions }) {
  const { user } = useAuth();
  const { t } = useTranslation();

  return (
    <div>
      {/* Fixed university header — full width, above everything */}
      <div className="global-uni-header">
        <UniversityHeader />
      </div>

      {/* Sidebar starts below the header */}
      <Sidebar />

      {/* Main content starts below the header, beside the sidebar */}
      <div className="main-content">
        {/* Page topbar */}
        <div className="topbar d-flex align-items-center justify-content-between">
          <div>
            <h6 className="mb-0 fw-semibold text-dark">{title || t('common.dashboard')}</h6>
          </div>
          <div className="d-flex align-items-center gap-3">
            {actions && <div className="d-flex align-items-center gap-2">{actions}</div>}
            <div className="d-flex align-items-center gap-2">
              <span className="badge bg-primary" style={{ fontSize: '0.72rem' }}>
                {t(`profile.roles.${user?.role}`, { defaultValue: user?.role?.replace(/_/g, ' ').toUpperCase() })}
              </span>
              {user?.role !== 'admin' && !['registrar', 'cost_officer', 'revenue_officer', 'alumni_officer'].includes(user?.role) && (
                <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                  {user?.full_name}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  );
}

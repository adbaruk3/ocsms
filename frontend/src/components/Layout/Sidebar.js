import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';

const navConfig = {
  student: [
    { to: '/student/dashboard', icon: 'bi-house-door', labelKey: 'nav.studentDashboard' },
    { to: '/student/agreement', icon: 'bi-file-earmark-text', labelKey: 'nav.myAgreement' },
    { to: '/student/cost', icon: 'bi-cash-stack', labelKey: 'nav.myCost' },
    { to: '/student/payment', icon: 'bi-receipt', labelKey: 'nav.paymentStatus' },
  ],
  faculty_officer: [
    { to: '/faculty/dashboard', icon: 'bi-house-door', labelKey: 'nav.studentDashboard' },
    { to: '/faculty/agreements', icon: 'bi-file-earmark-check', labelKey: 'nav.reviewAgreements' },
    { to: '/faculty/verified-agreements', icon: 'bi-check-circle', labelKey: 'nav.verifiedAgreements' },
    { to: '/faculty/students', icon: 'bi-people', labelKey: 'nav.studentsNav' },
  ],
  cost_officer: [
    { to: '/cost-officer/dashboard', icon: 'bi-house-door', labelKey: 'nav.studentDashboard' },
    { to: '/cost-officer/agreements', icon: 'bi-calculator', labelKey: 'nav.assignCosts' },
    { to: '/cost-officer/verified-students', icon: 'bi-check-circle', labelKey: 'nav.verifiedStudents' },
    { to: '/cost-officer/reports', icon: 'bi-bar-chart-line', labelKey: 'nav.financialReports' },
  ],
  revenue_officer: [
    { to: '/revenue/dashboard', icon: 'bi-house-door', labelKey: 'nav.studentDashboard' },
    { to: '/revenue/unpaid', icon: 'bi-cash-coin', labelKey: 'nav.recordPayment' },
    { to: '/revenue/payments', icon: 'bi-receipt-cutoff', labelKey: 'nav.paymentRecords' },
  ],
  alumni_officer: [
    { to: '/alumni/dashboard', icon: 'bi-house-door', labelKey: 'nav.studentDashboard' },
    { to: '/alumni/paid-students', icon: 'bi-people', labelKey: 'nav.paidStudents' },
    { to: '/alumni/given-reports', icon: 'bi-mortarboard', labelKey: 'nav.givenReports' },
  ],
  admin: [
    { to: '/admin/dashboard', icon: 'bi-house-door', labelKey: 'nav.studentDashboard' },
    { to: '/admin/users', icon: 'bi-person-gear', labelKey: 'nav.manageUsers' },
    { to: '/admin/students', icon: 'bi-person-badge', labelKey: 'nav.studentsNav' },
    { to: '/admin/deactivated-students', icon: 'bi-mortarboard', labelKey: 'nav.deactivatedStudents' },
    { to: '/admin/departments', icon: 'bi-building', labelKey: 'nav.departments' },
    { to: '/admin/reports', icon: 'bi-graph-up-arrow', labelKey: 'nav.adminReports' },
    { to: '/admin/logs', icon: 'bi-journal-text', labelKey: 'nav.activityLogs' },
  ],
  registrar: [
    { to: '/registrar/dashboard', icon: 'bi-house-door', labelKey: 'nav.studentDashboard' },
    { to: '/registrar/upload', icon: 'bi-cloud-upload', labelKey: 'nav.uploadStudents' },
    { to: '/registrar/students', icon: 'bi-people', labelKey: 'nav.manageStudents' },
  ],
};

export default function Sidebar() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const links = navConfig[user.role] || [];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="sidebar">

      {/* Navigation */}
      <div className="sidebar-section-label">{t('common.navigation')}</div>
      <nav className="sidebar-nav">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `sidebar-nav-item ${isActive ? 'sidebar-nav-item--active' : ''}`
            }
          >
            <span className="sidebar-nav-icon">
              <i className={`bi ${link.icon}`}></i>
            </span>
            <span className="sidebar-nav-label">{t(link.labelKey)}</span>
          </NavLink>
        ))}
      </nav>

      {/* Account */}
      <div className="sidebar-footer">
        <div className="sidebar-divider"></div>
        <div className="sidebar-section-label">{t('common.account')}</div>
        <NavLink
          to="/change-password"
          className={({ isActive }) =>
            `sidebar-account-btn sidebar-profile-btn ${isActive ? 'active' : ''}`
          }
        >
          <i className="bi bi-person-circle"></i>
          <span>{t('common.myProfile')}</span>
        </NavLink>
        <button className="sidebar-account-btn sidebar-logout-btn-new" onClick={handleLogout}>
          <i className="bi bi-box-arrow-right"></i>
          <span>{t('common.logout')}</span>
        </button>
      </div>

    </div>
  );
}

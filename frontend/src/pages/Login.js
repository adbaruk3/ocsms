import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import UniversityHeader from '../components/Common/UniversityHeader';
import { getApiErrorMessage } from '../services/api';

const roleRedirects = {
  student: '/student/dashboard',
  faculty_officer: '/faculty/dashboard',
  cost_officer: '/cost-officer/dashboard',
  revenue_officer: '/revenue/dashboard',
  alumni_officer: '/alumni/dashboard',
  admin: '/admin/dashboard',
  registrar: '/registrar/dashboard',
};

export default function Login() {
  const { t } = useTranslation();
  const [form, setForm] = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(form.username.trim(), form.password);
      navigate(roleRedirects[user.role] || '/');
    } catch (err) {
      const rawMessage = err?.response?.data?.message || '';
      const isDeactivated = err?.response?.data?.deactivated === true;
      const isInvalidCreds = rawMessage === 'Invalid username or password.';
      const errorMessage = isDeactivated
        ? t('auth.accountDeactivatedMsg')
        : isInvalidCreds
          ? t('auth.invalidCredentials')
          : getApiErrorMessage(err, t('auth.loginFailedMsg'));
      setError(errorMessage);
      setTimeout(() => setError(''), 15000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
      {/* University Header at top */}
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100, boxShadow: '0 2px 8px rgba(0,0,0,0.15)' }}>
        <UniversityHeader />
      </div>

      {/* Login card centered */}
      <div className="login-card">
        <div className="login-logo">
          <img
            src={require('../assets/bdu-logo.png')}
            alt="BDU Logo"
            style={{ width: 200, height: 200, objectFit: 'contain', borderRadius: '50%', marginBottom: '0.75rem' }}
          />
          <h5 className="fw-bold text-dark mb-0">{t('common.appName')}</h5>
          <p className="text-muted small mb-0">{t('auth.signIn')}</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label">{t('auth.usernameOrStudentId')}</label>
            <div className="input-group">
              <span className="input-group-text bg-light border-end-0">
                <i className="bi bi-person text-muted"></i>
              </span>
              <input
                type="text"
                className="form-control border-start-0"
                placeholder={t('auth.enterUsername')}
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="form-label">{t('common.password')}</label>
            <div className="input-group">
              <span className="input-group-text bg-light border-end-0">
                <i className="bi bi-lock text-muted"></i>
              </span>
              <input
                type={showPass ? 'text' : 'password'}
                className="form-control border-start-0 border-end-0"
                placeholder={t('auth.enterPassword')}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />
              <button type="button" className="input-group-text bg-light" onClick={() => setShowPass(!showPass)}>
                <i className={`bi ${showPass ? 'bi-eye-slash' : 'bi-eye'} text-muted`}></i>
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary w-100 py-2" disabled={loading}>
            {loading ? (
              <><span className="spinner-border spinner-border-sm me-2"></span>{t('auth.signingIn')}</>
            ) : (
              <><i className="bi bi-box-arrow-in-right me-2"></i>{t('auth.loginButton')}</>
            )}
          </button>
          {error && (
            <div className="alert alert-danger mt-3 mb-0" role="alert">
              {error.split('\n').map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          )}
        </form>

        <div className="text-center mt-3">
          <Link to="/forgot-password" className="text-decoration-none small">
            <i className="bi bi-question-circle me-1"></i>{t('auth.forgotPassword')}
          </Link>
        </div>

        <div className="text-center mt-2">
          <small className="text-muted">
            {t('auth.defaultPassword')} <code>BDU@[StudentID]</code>
          </small>
        </div>
      </div>
    </div>
  );
}

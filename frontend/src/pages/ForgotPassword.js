import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import UniversityHeader from '../components/Common/UniversityHeader';
import api from '../services/api';

export default function ForgotPassword() {
  const { t } = useTranslation();
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await api.post('/auth/forgot-password', {
        username: username.trim(),
      });
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.message || t('auth.loginFailedMsg'));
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

      {/* Forgot Password card centered */}
      <div className="login-card">
        <div className="login-logo">
          <img
            src={require('../assets/bdu-logo.png')}
            alt="BDU Logo"
            style={{ width: 150, height: 150, objectFit: 'contain', borderRadius: '50%', marginBottom: '0.75rem' }}
          />
          <h5 className="fw-bold text-dark mb-0">{t('auth.forgotPasswordTitle')}</h5>
          <p className="text-muted small mb-0">{t('auth.forgotPasswordSubtitle')}</p>
        </div>

        {success ? (
          <div className="alert alert-success d-flex align-items-center gap-2 mb-3">
            <i className="bi bi-check-circle-fill"></i>
            <strong>{t('auth.requestSubmitted')}</strong>
          </div>
        ) : (
          <>
            {error && (
              <div className="alert alert-danger d-flex align-items-center gap-2 mb-3">
                <i className="bi bi-exclamation-triangle-fill"></i>
                <span>{error}</span>
              </div>
            )}

            <div className="alert alert-info d-flex align-items-start gap-2 mb-3">
              <i className="bi bi-info-circle-fill mt-1"></i>
              <small>{t('auth.forgotPasswordInfo')}</small>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="form-label">{t('auth.usernameOrStudentId')}</label>
                <div className="input-group">
                  <span className="input-group-text bg-light border-end-0">
                    <i className="bi bi-person text-muted"></i>
                  </span>
                  <input
                    type="text"
                    className="form-control border-start-0"
                    placeholder={t('auth.enterUsername')}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    autoFocus
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary w-100 py-2 mb-2" disabled={loading}>
                {loading ? (
                  <><span className="spinner-border spinner-border-sm me-2"></span>{t('auth.submittingRequest')}</>
                ) : (
                  <><i className="bi bi-send me-2"></i>{t('auth.submitRequest')}</>
                )}
              </button>
            </form>
          </>
        )}

        <div className="text-center mt-3">
          <Link to="/" className="text-decoration-none small">
            <i className="bi bi-arrow-left me-1"></i>{t('auth.backToLoginBtn')}
          </Link>
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Layout from '../components/Layout/Layout';
import { authAPI } from '../services/api';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';

const ROLE_LABELS = {
  admin: 'System Administrator',
  registrar: 'Registrar Officer',
  faculty_officer: 'Faculty Officer',
  cost_officer: 'Cost Share Officer',
  revenue_officer: 'Revenue Officer',
  alumni_officer: 'Alumni Officer',
  student: 'Student',
};

export default function MyProfile() {
  const { t } = useTranslation();
  const { user, setUser } = useAuth();

  // Profile form
  const [profileForm, setProfileForm] = useState({
    full_name: user?.full_name || '',
    phone: user?.studentProfile?.phone || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Password form
  const [passForm, setPassForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [savingPass, setSavingPass] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const getRoleLabel = (role) => {
    return t(`profile.roles.${role}`, { defaultValue: ROLE_LABELS[role] || role });
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await authAPI.updateProfile({
        full_name: profileForm.full_name,
        phone: profileForm.phone,
      });
      setUser({ ...user, full_name: profileForm.full_name });
      toast.success(t('profile.profileUpdated'));
    } catch (err) {
      toast.error(err.response?.data?.message || t('profile.profileUpdateFailed'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    if (passForm.new_password !== passForm.confirm_password) {
      toast.error(t('profile.passwordsDoNotMatch'));
      return;
    }
    if (passForm.new_password.length < 6) {
      toast.error(t('profile.passwordMinLength'));
      return;
    }
    setSavingPass(true);
    try {
      await authAPI.changePassword({
        current_password: passForm.current_password,
        new_password: passForm.new_password,
      });
      toast.success(t('profile.passwordChanged'));
      setPassForm({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || t('profile.passwordChangeFailed'));
    } finally {
      setSavingPass(false);
    }
  };

  const sp = user?.studentProfile;

  return (
    <Layout title={t('profile.myProfile')}>
      <div className="row g-4 justify-content-center">

        {/* Left — Profile Info */}
        <div className="col-lg-4">
          {/* Avatar Card */}
          <div className="form-card text-center mb-3">
            <div style={{
              width: 72, height: 72, borderRadius: '50%', background: '#dbeafe',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '2rem', margin: '0 auto 0.75rem'
            }}>
              <i className="bi bi-person-circle text-primary"></i>
            </div>
            <div className="fw-bold" style={{ fontSize: '1.05rem' }}>{user?.full_name}</div>
            <div className="text-muted small mb-1">@{user?.username}</div>
            <span className="badge" style={{ background: '#dbeafe', color: '#1d4ed8', fontSize: '0.75rem' }}>
              {getRoleLabel(user?.role)}
            </span>

            {sp && (
              <div className="mt-3 pt-3 border-top text-start">
                {[
                  [t('profile.studentId'), sp.student_id],
                  [t('common.department'), sp.department_name],
                  [t('common.faculty'), sp.faculty || '—'],
                  [t('profile.graduationYear'), sp.year_of_graduation || '—'],
                  [t('common.gender'), sp.gender],
                ].map(([label, value]) => (
                  <div key={label} className="d-flex justify-content-between mb-1">
                    <span className="text-muted small">{label}</span>
                    <span className="small fw-semibold">{value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right — Edit Forms */}
        <div className="col-lg-6">

          {/* Edit Profile */}
          <div className="form-card mb-3">
            <h6 className="fw-semibold mb-3">
              <i className="bi bi-person me-2 text-primary"></i>{t('profile.editProfile')}
            </h6>
            <form onSubmit={handleProfileSave}>
              <div className="mb-3">
                <label className="form-label">{t('profile.fullName')}</label>
                <input type="text" className="form-control" value={profileForm.full_name}
                  onChange={e => setProfileForm({ ...profileForm, full_name: e.target.value })}
                  required placeholder={t('profile.yourFullName')} />
              </div>
              {user?.role === 'student' && (
                <div className="mb-3">
                  <label className="form-label">{t('profile.phoneOptional')}</label>
                  <input type="text" className="form-control" value={profileForm.phone}
                    onChange={e => setProfileForm({ ...profileForm, phone: e.target.value })}
                    placeholder="+251..." />
                </div>
              )}
              <div className="mb-3">
                <label className="form-label">{t('common.username')}</label>
                <input type="text" className="form-control bg-light" value={user?.username || ''} disabled />
                <div className="text-muted" style={{ fontSize: '0.72rem', marginTop: 4 }}>{t('profile.usernameCannotChange')}</div>
              </div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={savingProfile}>
                {savingProfile ? <><span className="spinner-border spinner-border-sm me-1"></span>{t('common.saving')}</> : <><i className="bi bi-check-circle me-1"></i>{t('profile.saveChanges')}</>}
              </button>
            </form>
          </div>

          {/* Change Password */}
          <div className="form-card">
            <h6 className="fw-semibold mb-3">
              <i className="bi bi-key me-2 text-warning"></i>{t('profile.changePasswordTitle')}
            </h6>
            <form onSubmit={handlePasswordSave}>
              <div className="mb-3">
                <label className="form-label">{t('profile.currentPassword')}</label>
                <div className="input-group">
                  <input type={showCurrent ? 'text' : 'password'} className="form-control"
                    value={passForm.current_password}
                    onChange={e => setPassForm({ ...passForm, current_password: e.target.value })}
                    required placeholder={t('profile.enterCurrentPassword')} />
                  <button type="button" className="input-group-text bg-light" onClick={() => setShowCurrent(!showCurrent)}>
                    <i className={`bi ${showCurrent ? 'bi-eye-slash' : 'bi-eye'} text-muted`}></i>
                  </button>
                </div>
              </div>
              <div className="mb-3">
                <label className="form-label">{t('profile.newPassword')}</label>
                <div className="input-group">
                  <input type={showNew ? 'text' : 'password'} className="form-control"
                    value={passForm.new_password}
                    onChange={e => setPassForm({ ...passForm, new_password: e.target.value })}
                    required placeholder={t('profile.atLeast6Chars')} minLength={6} />
                  <button type="button" className="input-group-text bg-light" onClick={() => setShowNew(!showNew)}>
                    <i className={`bi ${showNew ? 'bi-eye-slash' : 'bi-eye'} text-muted`}></i>
                  </button>
                </div>
              </div>
              <div className="mb-4">
                <label className="form-label">{t('profile.confirmNewPassword')}</label>
                <div className="input-group">
                  <input type={showConfirm ? 'text' : 'password'} className="form-control"
                    value={passForm.confirm_password}
                    onChange={e => setPassForm({ ...passForm, confirm_password: e.target.value })}
                    required placeholder={t('profile.reEnterNewPassword')} />
                  <button type="button" className="input-group-text bg-light" onClick={() => setShowConfirm(!showConfirm)}>
                    <i className={`bi ${showConfirm ? 'bi-eye-slash' : 'bi-eye'} text-muted`}></i>
                  </button>
                </div>
                {passForm.confirm_password && passForm.new_password !== passForm.confirm_password && (
                  <div className="text-danger small mt-1">
                    <i className="bi bi-exclamation-circle me-1"></i>{t('profile.passwordsDoNotMatch')}
                  </div>
                )}
              </div>
              <button type="submit" className="btn btn-warning btn-sm text-white" disabled={savingPass}>
                {savingPass ? <><span className="spinner-border spinner-border-sm me-1"></span>{t('common.updating')}</> : <><i className="bi bi-shield-lock me-1"></i>{t('profile.updatePassword')}</>}
              </button>
            </form>
          </div>

        </div>
      </div>
    </Layout>
  );
}

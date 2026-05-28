import React from 'react';
import { useTranslation } from 'react-i18next';
import bduLogo from '../../assets/bdu-logo.png';

export default function UniversityHeader({ subtitle }) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language?.startsWith('am') ? 'am' : 'en';

  const handleLanguageChange = (lng) => {
    i18n.changeLanguage(lng);
  };

  return (
    <div className="uni-header" style={{ position: 'relative' }}>
      <div className="uni-header-inner">
        {/* BDU Logo */}
        <div className="uni-header-seal">
          <img src={bduLogo} alt={t('common.university')} className="uni-logo-img" />
        </div>

        {/* Center text */}
        <div className="uni-header-text">
          <div className="uni-header-name">{t('common.university')}</div>
          <div className="uni-header-ocsms">{t('common.appName')}</div>
          <div className="uni-header-institute">{t('common.institute')}</div>
          {subtitle && <div className="uni-header-subtitle">{subtitle}</div>}
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          top: 18,
          right: 18,
          display: 'flex',
          gap: '0.35rem',
        }}
      >
        <button
          type="button"
          className={`btn btn-sm ${currentLang === 'en' ? 'btn-primary text-white' : 'btn-outline-secondary'}`}
          onClick={() => handleLanguageChange('en')}
        >
          {t('language.en')}
        </button>
        <button
          type="button"
          className={`btn btn-sm ${currentLang === 'am' ? 'btn-primary text-white' : 'btn-outline-secondary'}`}
          onClick={() => handleLanguageChange('am')}
        >
          {t('language.am')}
        </button>
      </div>

      {/* Gradient divider */}
      <div className="uni-header-divider"></div>
    </div>
  );
}

/**
 * Internationalization (i18n) Configuration
 * ============================================
 * Sets up multi-language support (English and Amharic)
 * 
 * Supported Languages:
 * - English (en)
 * - Amharic (am) - Ethiopian language
 * 
 * Language Switching:
 * - Current language stored in localStorage as 'ocsms_lang'
 * - Changes persist across sessions
 * - Default language: English
 * 
 * Usage: Use useTranslation hook in components
 * const { t } = useTranslation();
 * t('common.submit') -> gets translated text
 */

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector'; // Auto-detect browser language

// Import translation JSON files for each language
import enTranslation from './locales/en/translation.json';
import amTranslation from './locales/am/translation.json';

i18n
  .use(LanguageDetector) // Auto-detect user's preferred language
  .use(initReactI18next) // Integrate with React
  .init({
    // Define available languages and their translations
    resources: {
      en: { translation: enTranslation },
      am: { translation: amTranslation },
    },
    // Languages the app supports
    supportedLngs: ['en', 'am'],
    // Default language if user's preference not available
    fallbackLng: 'en',
    // Load language without region code (e.g., 'en' not 'en-US')
    load: 'languageOnly',
    // Get initial language from localStorage or use 'en'
    lng: localStorage.getItem('ocsms_lang') || 'en',
    // Don't escape special characters in translations
    interpolation: {
      escapeValue: false,
    },
    // Store language preference in localStorage so it persists
    detection: {
      order: ['localStorage'],
      caches: ['localStorage'],
      lookupLocalStorage: 'ocsms_lang',
    },
  });

export default i18n;

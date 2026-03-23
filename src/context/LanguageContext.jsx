import React, { createContext, useContext, useState } from 'react';
import { getTranslation } from '../i18n/translations';

// ─── Supported languages ──────────────────────────────────────────────────────
export const LANGUAGES = [
  { code: 'af', bcp: 'af-ZA', label: 'Afrikaans', flag: '🇿🇦' },
  { code: 'sq', bcp: 'sq-AL', label: 'Albanian', flag: '🇦🇱' },
  { code: 'ar', bcp: 'ar-SA', label: 'العربية (Arabic)', flag: '🇸🇦' },
  { code: 'bn', bcp: 'bn-IN', label: 'বাংলা (Bengali)', flag: '🇮🇳' },
  { code: 'bg', bcp: 'bg-BG', label: 'Bulgarian', flag: '🇧🇬' },
  { code: 'ca', bcp: 'ca-ES', label: 'Catalan', flag: '🇪🇸' },
  { code: 'zh', bcp: 'zh-CN', label: '中文 (Chinese)', flag: '🇨🇳' },
  { code: 'hr', bcp: 'hr-HR', label: 'Croatian', flag: '🇭🇷' },
  { code: 'cs', bcp: 'cs-CZ', label: 'Czech', flag: '🇨🇿' },
  { code: 'da', bcp: 'da-DK', label: 'Danish', flag: '🇩🇰' },
  { code: 'nl', bcp: 'nl-NL', label: 'Nederlands (Dutch)', flag: '🇳🇱' },
  { code: 'en', bcp: 'en-IN', label: 'English', flag: '🇮🇳' },
  { code: 'et', bcp: 'et-EE', label: 'Estonian', flag: '🇪🇪' },
  { code: 'fi', bcp: 'fi-FI', label: 'Finnish', flag: '🇫🇮' },
  { code: 'fr', bcp: 'fr-FR', label: 'Français (French)', flag: '🇫🇷' },
  { code: 'de', bcp: 'de-DE', label: 'Deutsch (German)', flag: '🇩🇪' },
  { code: 'el', bcp: 'el-GR', label: 'Greek', flag: '🇬🇷' },
  { code: 'gu', bcp: 'gu-IN', label: 'ગુજરાતી (Gujarati)', flag: '🇮🇳' },
  { code: 'he', bcp: 'he-IL', label: 'Hebrew', flag: '🇮🇱' },
  { code: 'hi', bcp: 'hi-IN', label: 'हिन्दी (Hindi)', flag: '🇮🇳' },
  { code: 'hu', bcp: 'hu-HU', label: 'Hungarian', flag: '🇭🇺' },
  { code: 'id', bcp: 'id-ID', label: 'Indonesian', flag: '🇮🇩' },
  { code: 'it', bcp: 'it-IT', label: 'Italiano (Italian)', flag: '🇮🇹' },
  { code: 'ja', bcp: 'ja-JP', label: '日本語 (Japanese)', flag: '🇯🇵' },
  { code: 'kn', bcp: 'kn-IN', label: 'ಕನ್ನಡ (Kannada)', flag: '🇮🇳' },
  { code: 'ko', bcp: 'ko-KR', label: '한국어 (Korean)', flag: '🇰🇷' },
  { code: 'lv', bcp: 'lv-LV', label: 'Latvian', flag: '🇱🇻' },
  { code: 'lt', bcp: 'lt-LT', label: 'Lithuanian', flag: '🇱🇹' },
  { code: 'ms', bcp: 'ms-MY', label: 'Malay', flag: '🇲🇾' },
  { code: 'ml', bcp: 'ml-IN', label: 'മലയാളം (Malayalam)', flag: '🇮🇳' },
  { code: 'mr', bcp: 'mr-IN', label: 'मराठी (Marathi)', flag: '🇮🇳' },
  { code: 'ne', bcp: 'ne-NP', label: 'Nepali', flag: '🇳🇵' },
  { code: 'no', bcp: 'no-NO', label: 'Norwegian', flag: '🇳🇴' },
  { code: 'or', bcp: 'or-IN', label: 'ଓଡ଼ିଆ (Odia)', flag: '🇮🇳' },
  { code: 'fa', bcp: 'fa-IR', label: 'Persian', flag: '🇮🇷' },
  { code: 'pl', bcp: 'pl-PL', label: 'Polish', flag: '🇵🇱' },
  { code: 'pt', bcp: 'pt-BR', label: 'Português (Portuguese)', flag: '🇧🇷' },
  { code: 'pa', bcp: 'pa-IN', label: 'ਪੰਜਾਬੀ (Punjabi)', flag: '🇮🇳' },
  { code: 'ro', bcp: 'ro-RO', label: 'Romanian', flag: '🇷🇴' },
  { code: 'ru', bcp: 'ru-RU', label: 'Русский (Russian)', flag: '🇷🇺' },
  { code: 'sr', bcp: 'sr-RS', label: 'Serbian', flag: '🇷🇸' },
  { code: 'sk', bcp: 'sk-SK', label: 'Slovak', flag: '🇸🇰' },
  { code: 'sl', bcp: 'sl-SI', label: 'Slovenian', flag: '🇸🇮' },
  { code: 'es', bcp: 'es-ES', label: 'Español (Spanish)', flag: '🇪🇸' },
  { code: 'sw', bcp: 'sw-KE', label: 'Swahili', flag: '🇰🇪' },
  { code: 'sv', bcp: 'sv-SE', label: 'Swedish', flag: '🇸🇪' },
  { code: 'ta', bcp: 'ta-IN', label: 'தமிழ் (Tamil)', flag: '🇮🇳' },
  { code: 'te', bcp: 'te-IN', label: 'తెలుగు (Telugu)', flag: '🇮🇳' },
  { code: 'th', bcp: 'th-TH', label: 'Thai', flag: '🇹🇭' },
  { code: 'tr', bcp: 'tr-TR', label: 'Türkçe (Turkish)', flag: '🇹🇷' },
  { code: 'uk', bcp: 'uk-UA', label: 'Ukrainian', flag: '🇺🇦' },
  { code: 'ur', bcp: 'ur-IN', label: 'اردو (Urdu)', flag: '🇮🇳' },
  { code: 'vi', bcp: 'vi-VN', label: 'Vietnamese', flag: '🇻🇳' },
  { code: 'cy', bcp: 'cy-GB', label: 'Welsh', flag: '🇬🇧' }
].sort((a, b) => a.label.localeCompare(b.label));

export const DEFAULT_LANG = LANGUAGES.find(l => l.code === 'en');

// ─── Context ──────────────────────────────────────────────────────────────────
const LangContext = createContext(null);

export function LanguageProvider({ children }) {
  const [uiLang, setUiLang] = useState(() => {
    const saved = localStorage.getItem('fc-ui-lang');
    return LANGUAGES.find(l => l.code === saved) || DEFAULT_LANG;
  });

  const [contentLang, setContentLang] = useState(() => {
    const saved = localStorage.getItem('fc-content-lang');
    return LANGUAGES.find(l => l.code === saved) || DEFAULT_LANG;
  });

  const chooseUiLang = (code) => {
    const found = LANGUAGES.find(l => l.code === code) || DEFAULT_LANG;
    setUiLang(found);
    localStorage.setItem('fc-ui-lang', found.code);
  };

  const chooseContentLang = (code) => {
    const found = LANGUAGES.find(l => l.code === code) || DEFAULT_LANG;
    setContentLang(found);
    localStorage.setItem('fc-content-lang', found.code);
  };

  // t(key) - returns translated string for the current UI language
  const translations = getTranslation(uiLang.code);
  const t = (key) => translations[key] || getTranslation('en')[key] || key;

  return (
    <LangContext.Provider value={{ uiLang, contentLang, chooseUiLang, chooseContentLang, t }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  return useContext(LangContext);
}

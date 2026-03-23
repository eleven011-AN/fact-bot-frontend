import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import TruthRadar from './layouts/TruthRadar';
import PipelineLive from './layouts/PipelineLive';
import EvidenceVault from './layouts/EvidenceVault';
import ProfileDrawer from './components/ProfileDrawer';
import LoginScreen from './components/LoginScreen';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider, useLang, LANGUAGES } from './context/LanguageContext';
import './index.css';

const API_URL = 'https://fact-bot-backend.onrender.com/api/verify';

/* Global spin keyframe used by all layouts */
const spinStyle = document.createElement('style');
spinStyle.textContent = `@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`;
document.head.appendChild(spinStyle);

function AppInner() {
  const [status, setStatus] = useState('idle');
  const [report, setReport] = useState(null);
  const [error, setError] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem('fc-theme') || 'radar');
  const [appearance, setAppearance] = useState(() => localStorage.getItem('fc-appearance') || 'system');
  const [accentColor, setAccentColor] = useState(() => localStorage.getItem('fc-accent') || 'emerald');
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const { contentLang, t } = useLang();
  const { user, loading } = useAuth();

  useEffect(() => {
    const isDark = appearance === 'dark' || (appearance === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (!isDark) {
      document.body.classList.add('theme-light');
    } else {
      document.body.classList.remove('theme-light');
    }
  }, [appearance]);

  const handleAppearanceChange = (appr) => {
    setAppearance(appr);
    localStorage.setItem('fc-appearance', appr);
  };

  const handleAccentChange = (acc) => {
    setAccentColor(acc);
    localStorage.setItem('fc-accent', acc);
  };

  const handleThemeChange = (t) => {
    setTheme(t);
    localStorage.setItem('fc-theme', t);
  };

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3000);
  };

  const handleVerify = async (data) => {
    setStatus('extracting');
    setReport(null);
    setError(null);
    try {
      // Find full language label to send to backend
      const langLabel = contentLang.label.replace(/\s*\(.*\)/, '').trim(); // strip native script, e.g. "हिन्दी (Hindi)" → "Hindi"
      const res = await axios.post(API_URL, { ...data, language: langLabel });
      setStatus('searching');
      await new Promise(r => setTimeout(r, 600));
      setStatus('verifying');
      await new Promise(r => setTimeout(r, 600));
      setReport({ ...res.data, _currentLang: contentLang.code });
      setStatus('done');
    } catch (err) {
      if (err.response?.status === 429) {
        setError(t('quotaExceeded'));
      } else {
        setError(err.response?.data?.detail || err.message || 'An error occurred.');
      }
      setStatus('idle');
    }
  };

  const handleReset = () => {
    setStatus('idle');
    setReport(null);
    setError(null);
  };

  useEffect(() => {
    if (!report || status !== 'done' || !report.claims || report.claims.length === 0) return;
    const targetLang = contentLang.code;
    if (report._currentLang === targetLang) return; // Already translated

    const translateActiveReport = async () => {
      const texts = [];
      report.claims.forEach(c => texts.push(c.text || "", c.verdict || "", c.explanation || ""));

      try {
        const res = await axios.post('https://fact-bot-backend.onrender.com/api/translate', { texts, target_lang: targetLang });
        const translated = res.data.translated;
        let idx = 0;
        const newClaims = report.claims.map(c => ({
          ...c,
          text: translated[idx++],
          verdict: translated[idx++],
          explanation: translated[idx++]
        }));
        setReport(prev => ({ ...prev, claims: newClaims, _currentLang: targetLang }));
      } catch (err) {
        console.error("Instant translation failed:", err);
      }
    };
    translateActiveReport();
  }, [contentLang.code, report, status]);

  const layoutProps = { status, report, error, onVerify: handleVerify, onReset: handleReset };

  if (loading) return null;
  if (!user) return <LoginScreen />;

  return (
    <>
      <AnimatePresence mode="wait">
        {theme === 'radar' && <TruthRadar key="radar"    {...layoutProps} />}
        {theme === 'pipeline' && <PipelineLive key="pipeline" {...layoutProps} />}
        {theme === 'vault' && <EvidenceVault key="vault"    {...layoutProps} />}
      </AnimatePresence>

      <style>{`
        :root {
          --app-accent: ${accentColor === 'blue' ? '#3b82f6' :
          accentColor === 'rose' ? '#f43f5e' :
            accentColor === 'amber' ? '#f59e0b' :
              '#10b981'};
          --app-accent-glow: ${accentColor === 'blue' ? 'rgba(59,130,246,0.45)' :
          accentColor === 'rose' ? 'rgba(244,63,94,0.45)' :
            accentColor === 'amber' ? 'rgba(245,158,11,0.45)' :
              'rgba(16,185,129,0.35)'};
        }
        .tr-btn-primary, .pipeline-btn-primary, .pd-save-btn {
          background: var(--app-accent) !important;
          box-shadow: 0 0 15px var(--app-accent-glow), inset 0 0 5px rgba(255,255,255,0.2) !important;
        }
        .login-logo-icon {
          background: linear-gradient(135deg, #6366f1, var(--app-accent)) !important;
          box-shadow: 0 8px 16px var(--app-accent-glow) !important;
        }
      `}</style>


      {/* Global Profile Trigger Button */}
      <button
        className="app-profile-trigger"
        onClick={() => setIsProfileOpen(true)}
        style={{
          position: 'fixed',
          zIndex: 9000,
          ...(theme === 'vault' ? { bottom: 24, left: 24, top: 'auto' } : { top: 76, left: 20 })
        }}
      >
        AR
      </button>

      <ProfileDrawer
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        theme={theme}
        onThemeChange={handleThemeChange}
        appearance={appearance}
        onAppearanceChange={handleAppearanceChange}
        accentColor={accentColor}
        onAccentChange={handleAccentChange}
        onToast={showToast}
      />

      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 50 }}
            style={{
              position: 'fixed', bottom: 40, left: '50%', transform: 'translateX(-50%)',
              background: '#040a14', border: '1px solid rgba(16,185,129,0.3)',
              color: '#fff', padding: '12px 24px', borderRadius: 100, fontSize: 14,
              boxShadow: '0 8px 32px rgba(0,0,0,0.5)', zIndex: 999999, fontWeight: 500
            }}
          >
            {toastMsg}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <AppInner />
      </LanguageProvider>
    </AuthProvider>
  );
}

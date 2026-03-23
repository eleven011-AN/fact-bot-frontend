import React, { useState, useRef } from 'react';
import {
  ShieldCheck, Send, FileText, Link as LinkIcon, Camera, X, ScanLine, ArrowUpRight,
  Flame, Compass, Zap, Paperclip, Mic, MicOff, History, Clock, ChevronLeft, Trash2,
  CheckCircle2, Circle, Loader2, Cpu, Globe, Scale, ChevronRight
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import useInputState from '../hooks/useInputState';
import VerificationReport from '../components/VerificationReport';
import LanguageSelector from '../components/LanguageSelector';
import LiveExamplesFeed from '../components/LiveExamplesFeed';
import { useLang } from '../context/LanguageContext';
import './TruthRadar.css';

const HISTORY_KEY = 'factcheck_history';
function loadHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); } catch { return []; }
}
function verdictColor(v = '') {
  const lv = v.toLowerCase();
  if (lv.includes('true')) return '#10b981';
  if (lv.includes('false')) return '#f43f5e';
  if (lv.includes('partial')) return '#f59e0b';
  return '#64748b';
}

function getStepStatus(status, id) {
  const order = ['extracting', 'searching', 'verifying', 'done'];
  const ci = order.indexOf(status), si = order.indexOf(id);
  if (ci > si) return 'complete';
  if (ci === si) return 'current';
  return 'upcoming';
}

// ─── History Panel ────────────────────────────────────────────────────────────
function HistoryPanel({ open, onClose, onRerun }) {
  const { t } = useLang();
  const [items, setItems] = React.useState([]);
  React.useEffect(() => {
    if (open) setItems(loadHistory());
  }, [open]);

  const clear = () => { localStorage.removeItem(HISTORY_KEY); setItems([]); };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 800 }}
          />
          <motion.div
            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            style={{
              position: 'fixed', top: 0, right: 0, bottom: 0, width: 380, zIndex: 801,
              background: 'rgba(15,23,42,0.97)', backdropFilter: 'blur(24px)',
              borderLeft: '1px solid rgba(99,102,241,0.2)',
              boxShadow: '-24px 0 60px rgba(0,0,0,0.4)',
              display: 'flex', flexDirection: 'column',
            }}
          >
            <div style={{ padding: '20px 20px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', gap: 10 }}>
              <History size={18} color="#818cf8" />
              <span style={{ fontSize: 16, fontWeight: 800, color: '#f1f5f9', flex: 1 }}>{t('historyTitle')}</span>
              {items.length > 0 && (
                <button onClick={clear} style={{ background: 'none', border: 'none', color: '#f43f5e', cursor: 'pointer', padding: 4 }} title={t('clearAll')}>
                  <Trash2 size={15} />
                </button>
              )}
              <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'rgba(148,163,184,0.7)', cursor: 'pointer', padding: 4 }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {items.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'rgba(148,163,184,0.5)', marginTop: 60, fontSize: 14 }}>
                  <Clock size={36} style={{ margin: '0 auto 12px', display: 'block', opacity: 0.3 }} />
                  {t('noHistory')}
                </div>
              ) : (
                items.map((item, i) => (
                  <motion.button
                    key={item.id}
                    initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                    onClick={() => { onRerun(item.claim); onClose(); }}
                    style={{
                      background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)',
                      borderRadius: 14, padding: '12px 14px', cursor: 'pointer', textAlign: 'left',
                      transition: 'background 0.2s',
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(99,102,241,0.1)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.04)'}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: verdictColor(item.verdict), textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                        {item.verdict}
                      </span>
                      {item.score != null && (
                        <span style={{ fontSize: 11, color: verdictColor(item.verdict), fontWeight: 700 }}>
                          {Math.round(item.score * 100)}%
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 13, color: '#cbd5e1', fontWeight: 500, lineHeight: 1.45, marginBottom: 6 }}>
                      {item.claim}
                    </div>
                    <div style={{ fontSize: 11, color: 'rgba(148,163,184,0.5)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={10} /> {new Date(item.timestamp).toLocaleString()}
                    </div>
                  </motion.button>
                ))
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function TruthRadar({ status, report, error, onVerify, onReset, theme, setTheme, appearance, onAppearanceChange, accentColor, onAccentChange }) {
  const { t } = useLang();
  const lastClaimRef = useRef('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const inp = useInputState({
    onSubmit: (data) => {
      lastClaimRef.current = data.value;
      onVerify(data);
    }
  });

  const PIPELINE_STEPS = [
    { id: 'extracting', label: t('extractClaims'), desc: t('extractingClaimsDesc') || 'Deconstructing text into atomic facts', Icon: Cpu },
    { id: 'searching',  label: t('webRetrieval'),     desc: t('webRetrievalDesc') || 'Querying live data sources',            Icon: Globe },
    { id: 'verifying',  label: t('aiVerification'),   desc: t('aiVerificationDesc') || 'LLM synthesis & cross-referencing',     Icon: Scale },
  ];

  const showIdle = status === 'idle' && !error;
  const showPipeline = status !== 'idle' && status !== 'done';
  const showReport = status === 'done';

  const handleRerun = (claim) => {
    inp.setInputValue(claim);
    inp.setInputType('text');
    onReset();
  };

  return (
    <motion.div 
      className="tr-root"
      initial={{ opacity: 0, scale: 0.98, filter: 'blur(5px)' }}
      animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
      exit={{ opacity: 0, scale: 0.98, filter: 'blur(5px)' }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      <input ref={inp.fileInputRef} type="file" accept="image/*,.txt,.md,.csv,.json,.html,.htm,.xml,.log" style={{ display: 'none' }} onChange={inp.handleFileChange} />
      <div className="tr-radar-bg" />

      <HistoryPanel open={historyOpen} onClose={() => setHistoryOpen(false)} onRerun={handleRerun} />

      <div className="tr-topbar">
        <div className="tr-logo" style={{ background: 'none', padding: 0, width: 38, height: 38, overflow: 'visible' }}>
          <img src="/factbot-logo.png" alt="Fact Bot" style={{ width: 38, height: 38, borderRadius: 10, filter: 'drop-shadow(0 0 8px rgba(99,102,241,0.8))' }} />
        </div>
        <div className="tr-brand" style={{ display: 'flex', alignItems: 'center', gap: 0 }}>
          Fact<span style={{ background: 'linear-gradient(90deg,#818cf8,#a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Bot</span>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10 }}>
          <LanguageSelector variant="light" />
          <button
            onClick={() => setHistoryOpen(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)',
              borderRadius: 10, padding: '6px 14px', color: '#818cf8', fontWeight: 700,
              fontSize: 13, cursor: 'pointer', transition: 'all 0.2s',
            }}
          >
            <History size={15} /> {t('history')}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {error && (
          <motion.div className="tr-error" style={{ marginTop: 24 }}
            initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="tr-error-label">{t('verificationFailed')}</div>
            <div className="tr-error-text">{error}</div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showIdle && (
          <motion.div className="tr-hero" key="hero"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <div className="tr-hero-badge">
              <span className="tr-hero-badge-dot" />
              {t('heroLive')}
            </div>
            <h1 className="tr-headline">{t('heroTitle')}</h1>
            <div className="tr-sub">
              <p>{t('heroPara')}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {(showIdle || error) && (
          <motion.div key="card" className="tr-card" style={{ marginTop: showIdle ? 36 : 24 }}
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="tr-tabs">
              <button className={`tr-tab ${inp.inputType === 'text' ? 'active' : ''}`} onClick={() => inp.setInputType('text')}>
                <FileText size={13} /> {t('rawText')}
              </button>
              <button className={`tr-tab ${inp.inputType === 'url' ? 'active' : ''}`} onClick={() => inp.setInputType('url')}>
                <LinkIcon size={13} /> {t('urlTab')}
              </button>
            </div>
            <form onSubmit={inp.handleSubmit}>
              {inp.inputType === 'text' ? (
                <textarea className="tr-textarea" value={inp.inputValue}
                  onChange={e => inp.setInputValue(e.target.value)}
                  placeholder={t('inputPlaceholderText')} />
              ) : (
                <div className="tr-url-wrap">
                  <span className="tr-url-icon"><LinkIcon size={15} /></span>
                  <input type="text" className="tr-urlinput" value={inp.inputValue}
                    onChange={e => inp.setInputValue(e.target.value)}
                    placeholder={t('inputPlaceholderUrl')} />
                </div>
              )}
              <div className="tr-actions">
                <button type="button" className="tr-icon-btn" onClick={inp.openCamera} title={t('scanDocumentTitle')}><Camera size={18} /></button>
                <button type="button" className="tr-icon-btn" onClick={inp.openFilePicker} title={t('uploadFileTitle')}><Paperclip size={18} /></button>
                <button type="button" className={`tr-icon-btn tr-mic-btn ${inp.isListening ? 'listening' : ''}`} onClick={inp.toggleMic} title={inp.isListening ? t('micStop') : t('micSpeak')}>
                  {inp.isListening ? <MicOff size={18} /> : <Mic size={18} />}
                </button>
                <button type="submit" className="tr-submit-btn" disabled={!inp.inputValue.trim()}>
                  <Send size={15} /> {t('verifyBtn')}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showIdle && (
          <motion.div className="tr-pills-section" key="pills"
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.15 } }} exit={{ opacity: 0 }}>
            <LiveExamplesFeed onSelect={inp.handleSelectSuggestion} />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPipeline && (
          <motion.div className="tr-results" key="pipeline"
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <h3 style={{ fontSize: 24, fontWeight: 900, color: '#1e1b4b', letterSpacing: '-0.8px', textAlign: 'center', marginBottom: 28 }}>
              {t('intelligenceSweep')}
            </h3>
            <div style={{ display: 'flex', gap: 16 }}>
              {PIPELINE_STEPS.map((step, i) => {
                const s = getStepStatus(status, step.id);
                const { Icon } = step;
                return (
                  <motion.div key={step.id}
                    initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                    style={{
                      flex: 1, borderRadius: 20, padding: 20, border: '1.5px solid',
                      borderColor: s === 'complete' ? 'rgba(52,211,153,0.3)' : s === 'current' ? 'transparent' : 'rgba(226,232,240,0.8)',
                      background: s === 'current' ? 'linear-gradient(135deg,#6366f1,#7c3aed)' : s === 'complete' ? 'rgba(236,253,245,0.9)' : 'rgba(255,255,255,0.8)',
                      boxShadow: s === 'current' ? '0 12px 40px rgba(99,102,241,0.4)' : 'none',
                      transform: s === 'current' ? 'scale(1.04)' : 'scale(1)',
                      transition: 'all 0.4s ease',
                    }}>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                      <div style={{
                        width: 44, height: 44, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                        background: s === 'current' ? 'rgba(255,255,255,0.2)' : s === 'complete' ? 'rgba(52,211,153,0.15)' : 'rgba(226,232,240,0.5)',
                        color: s === 'current' ? '#fff' : s === 'complete' ? '#10b981' : 'rgba(148,163,184,0.6)',
                      }}>
                        {s === 'complete' ? <CheckCircle2 size={24} /> : s === 'current' ? <Loader2 size={24} style={{ animation: 'spin 0.8s linear infinite' }} /> : <Circle size={24} />}
                      </div>
                      <div>
                        <div style={{ fontSize: 11, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: 4,
                          color: s === 'current' ? 'rgba(255,255,255,0.8)' : s === 'complete' ? '#065f46' : 'rgba(148,163,184,0.7)' }}>
                          {step.label}
                        </div>
                        <div style={{ fontSize: 12, fontWeight: 500, lineHeight: 1.5,
                          color: s === 'current' ? 'rgba(255,255,255,0.7)' : s === 'complete' ? '#047857' : 'rgba(148,163,184,0.6)' }}>
                          {step.desc}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showReport && (
          <motion.div className="tr-results" key="report"
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}>
            <button
              onClick={onReset}
              style={{
                display: 'flex', alignItems: 'center', gap: 6, marginBottom: 20,
                background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)',
                borderRadius: 10, padding: '7px 14px', color: '#818cf8',
                fontWeight: 700, fontSize: 13, cursor: 'pointer', transition: 'all 0.2s',
              }}
            >
              <ChevronLeft size={15} /> {t('back')}
            </button>
            <VerificationReport report={report} />
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 24 }}>
              <button className="tr-reset-btn" onClick={onReset}>
                <span>{t('newVerify')}</span>
                <ArrowUpRight size={15} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Camera Modal ── */}
      <AnimatePresence>
        {inp.showCamera && (
          <motion.div
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 9000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          >
            <motion.div
              style={{ background: '#0f172a', borderRadius: 24, padding: 24, width: 480, maxWidth: '95vw', border: '1px solid rgba(99,102,241,0.3)', boxShadow: '0 24px 64px rgba(0,0,0,0.5)' }}
              initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div style={{ fontWeight: 800, color: '#fff', fontSize: 16 }}>Document Scanner</div>
                <button onClick={inp.closeCamera} style={{ background: 'none', border: 'none', color: 'rgba(148,163,184,0.7)', cursor: 'pointer' }}><X size={20} /></button>
              </div>
              <div style={{ background: '#000', borderRadius: 16, overflow: 'hidden', aspectRatio: '4/3', position: 'relative' }}>
                {inp.cameraError ? (
                  <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'rgba(148,163,184,0.7)', gap: 12, padding: 24 }}>
                    <Camera size={36} /><span style={{ fontSize: 13, textAlign: 'center' }}>{inp.cameraError}</span>
                  </div>
                ) : (
                  <video ref={inp.videoRef} autoPlay playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                )}
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                <button onClick={inp.closeCamera} style={{ flex: 1, padding: '12px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.1)', background: 'transparent', color: 'rgba(148,163,184,0.7)', cursor: 'pointer', fontWeight: 700 }}>Cancel</button>
                <button onClick={inp.captureAndScan} disabled={!!inp.cameraError} style={{ flex: 2, padding: '12px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', color: '#fff', fontWeight: 800, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <ScanLine size={16} /> Capture &amp; Verify
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

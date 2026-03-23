import React, { useState, useRef } from 'react';
import {
  ShieldCheck, Send, FileText, Link as LinkIcon, Camera, X, ScanLine, ArrowUpRight,
  Flame, Compass, Zap, CheckCircle2, Circle, Loader2, Cpu, Globe, Scale, ChevronRight,
  Paperclip, Mic, MicOff, History, Clock, ChevronLeft, Trash2
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import useInputState from '../hooks/useInputState';
import VerificationReport from '../components/VerificationReport';
import LanguageSelector from '../components/LanguageSelector';
import LiveExamplesFeed from '../components/LiveExamplesFeed';
import { useLang } from '../context/LanguageContext';
import './PipelineLive.css';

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
export default function PipelineLive({ status, report, error, onVerify, onReset, theme, setTheme, appearance, onAppearanceChange, accentColor, onAccentChange }) {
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
    { id: 'extracting', label: t('extractClaims'), Icon: Cpu },
    { id: 'searching',  label: t('searchEvidence'), Icon: Globe },
    { id: 'verifying',  label: t('verifyTruth'), Icon: Scale },
  ];

  const PREVIEW_CARDS = [
    { border: 'rgba(99,102,241,0.2)', iconBg: 'linear-gradient(135deg,#6366f1,#8b5cf6)', Icon: Cpu, title: t('claimExtraction') || 'Claim Extraction', desc: t('claimExtractionDesc') || 'Breaks any article or paragraph into atomic, verifiable facts instantly.' },
    { border: 'rgba(16,185,129,0.18)', iconBg: 'linear-gradient(135deg,#10b981,#34d399)', Icon: Globe, title: t('liveWebSearch') || 'Live Web Search', desc: t('liveWebSearchDesc') || 'Autonomous agents query real-time sources and retrieve current evidence.' },
    { border: 'rgba(245,158,11,0.18)', iconBg: 'linear-gradient(135deg,#f59e0b,#fbbf24)', Icon: Scale, title: t('aiSynthesis') || 'AI Synthesis', desc: t('aiSynthesisDesc') || 'Gemini Flash cross-references evidence and delivers a confident verdict.' },
  ];

  const isProcessing = status !== 'idle' && status !== 'done';
  const showIdle = status === 'idle';
  const showReport = status === 'done';

  const handleRerun = (claim) => {
    inp.setInputValue(claim);
    inp.setInputType('text');
    onReset();
  };

  return (
    <motion.div 
      className="pl-root"
      initial={{ opacity: 0, scale: 0.98, filter: 'blur(5px)' }}
      animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
      exit={{ opacity: 0, scale: 0.98, filter: 'blur(5px)' }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      <input ref={inp.fileInputRef} type="file" accept="image/*,.txt,.md,.csv,.json,.html,.htm,.xml,.log" style={{ display: 'none' }} onChange={inp.handleFileChange} />

      <HistoryPanel open={historyOpen} onClose={() => setHistoryOpen(false)} onRerun={handleRerun} />

      <div className="pl-topbar">
        <div className="pl-topbar-inner">
          <div className="pl-brand-mark">
            <div className="pl-brand-logo" style={{ background: 'none', padding: 0, overflow: 'visible' }}>
              <img src="/factbot-logo.png" alt="Fact Bot" style={{ width: 34, height: 34, borderRadius: 8, filter: 'drop-shadow(0 0 7px rgba(99,102,241,0.8))' }} />
            </div>
            <div className="pl-brand-name">Fact<span style={{ background: 'linear-gradient(90deg,#818cf8,#a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Bot</span></div>
          </div>

          <div className="pl-steps">
            {PIPELINE_STEPS.map((step, i) => {
              const s = isProcessing || showReport ? getStepStatus(showReport ? 'done' : status, step.id) : 'upcoming';
              const { Icon } = step;
              return (
                <React.Fragment key={step.id}>
                  <div className={`pl-step-chip ${s}`}>
                    <div className="pl-step-num">
                      {s === 'complete' ? <CheckCircle2 size={14} /> :
                       s === 'current'  ? <div className="pl-step-pulse" /> :
                                          <span>{i + 1}</span>}
                    </div>
                    <span className="pl-step-label">{step.label}</span>
                  </div>
                  {i < PIPELINE_STEPS.length - 1 && <ChevronRight size={16} className="pl-step-arrow" />}
                </React.Fragment>
              );
            })}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <LanguageSelector variant="dark" />
            <button
              onClick={() => setHistoryOpen(true)}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)',
                borderRadius: 10, padding: '6px 14px', color: '#818cf8', fontWeight: 700,
                fontSize: 13, cursor: 'pointer', transition: 'all 0.2s', whiteSpace: 'nowrap',
              }}
            >
              <History size={15} /> {t('history')}
            </button>
          </div>
        </div>
      </div>

      <div className="pl-inputbar">
        <div className="pl-inputbar-card">
          <div className="pl-input-tabs">
            <button className={`pl-input-tab ${inp.inputType === 'text' ? 'active' : ''}`} onClick={() => inp.setInputType('text')}>
              <FileText size={12} /> {t('rawText')}
            </button>
            <button className={`pl-input-tab ${inp.inputType === 'url' ? 'active' : ''}`} onClick={() => inp.setInputType('url')}>
              <LinkIcon size={12} /> {t('urlTab')}
            </button>
          </div>
          <form onSubmit={inp.handleSubmit}>
            <div className="pl-input-row">
              <input
                type="text" className="pl-text-input"
                value={inp.inputValue}
                onChange={e => inp.setInputValue(e.target.value)}
                placeholder={inp.inputType === 'text' ? t('inputPlaceholderText') : t('inputPlaceholderUrl')}
                disabled={isProcessing}
              />
              <button type="button" className="pl-icon-btn" onClick={inp.openCamera} disabled={isProcessing} title={t('scanDocumentTitle')}><Camera size={18} /></button>
              <button type="button" className="pl-icon-btn" onClick={inp.openFilePicker} disabled={isProcessing} title={t('uploadFileTitle')}><Paperclip size={18} /></button>
              <button type="button" className={`pl-icon-btn pl-mic-btn ${inp.isListening ? 'listening' : ''}`} onClick={inp.toggleMic} disabled={isProcessing} title={inp.isListening ? t('micStop') : t('micSpeak')}>
                {inp.isListening ? <MicOff size={18} /> : <Mic size={18} />}
              </button>
              <button type="submit" className="pl-submit-btn" disabled={isProcessing || !inp.inputValue.trim()}>
                {isProcessing
                  ? <><div style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} /> {t('processing')}</>
                  : <><Send size={14} /> {t('verify')}</>}
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="pl-content">
        <AnimatePresence>
          {error && (
            <motion.div className="pl-error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="pl-error-label">{t('verificationFailed')}</div>
              <div className="pl-error-text">{error}</div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showIdle && !error && (
            <motion.div key="idle" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <div className="pl-preview-cards">
                {PREVIEW_CARDS.map((c, i) => {
                  const { Icon } = c;
                  return (
                    <motion.div key={i} className="pl-preview-card"
                      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
                      <div className="pl-preview-icon" style={{ background: c.iconBg, boxShadow: `0 4px 14px ${c.border}` }}>
                        <Icon size={22} color="#fff" />
                      </div>
                      <div className="pl-preview-title">{c.title}</div>
                      <div className="pl-preview-desc">{c.desc}</div>
                    </motion.div>
                  );
                })}
              </div>

              <div style={{ marginTop: 28 }}>
                <LiveExamplesFeed onSelect={inp.handleSelectSuggestion} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isProcessing && (
            <motion.div key="processing" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <div style={{ textAlign: 'center', marginBottom: 24 }}>
                <div style={{ fontSize: 22, fontWeight: 900, color: '#1e1b4b', letterSpacing: '-0.5px' }}>{t('analysingClaim')}</div>
                <div style={{ fontSize: 13, color: 'rgba(100,116,139,0.8)', marginTop: 6 }}>{t('agentsWorking')}</div>
              </div>
              <div style={{ display: 'flex', gap: 14 }}>
                {PIPELINE_STEPS.map((step, i) => {
                  const s = getStepStatus(status, step.id);
                  const { Icon } = step;
                  return (
                    <motion.div key={step.id}
                      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                      style={{
                        flex: 1, borderRadius: 20, padding: 20,
                        border: `1.5px solid ${s === 'complete' ? 'rgba(52,211,153,0.3)' : s === 'current' ? 'transparent' : 'rgba(226,232,240,0.8)'}`,
                        background: s === 'current' ? 'linear-gradient(135deg,#6366f1,#7c3aed)' : s === 'complete' ? 'rgba(236,253,245,0.9)' : 'rgba(255,255,255,0.75)',
                        boxShadow: s === 'current' ? '0 12px 36px rgba(99,102,241,0.35)' : 'none',
                        transform: s === 'current' ? 'scale(1.04)' : 'scale(1)',
                        transition: 'all 0.4s ease',
                      }}>
                      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                        <div style={{ width: 40, height: 40, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center',
                          background: s === 'current' ? 'rgba(255,255,255,0.2)' : s === 'complete' ? 'rgba(52,211,153,0.15)' : 'rgba(226,232,240,0.5)',
                          color: s === 'current' ? '#fff' : s === 'complete' ? '#10b981' : 'rgba(148,163,184,0.6)' }}>
                          {s === 'complete' ? <CheckCircle2 size={22} /> : s === 'current' ? <Loader2 size={22} style={{ animation: 'spin 0.8s linear infinite' }} /> : <Icon size={22} />}
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 800,
                          color: s === 'current' ? '#fff' : s === 'complete' ? '#065f46' : 'rgba(148,163,184,0.7)' }}>
                          {step.label}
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
            <motion.div key="report" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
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
                <button className="pl-reset-btn" onClick={onReset}>
                  <span>{t('newVerify')}</span> <ArrowUpRight size={15} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {inp.showCamera && (
          <motion.div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 9000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div style={{ background: '#0f172a', borderRadius: 24, padding: 24, width: 480, maxWidth: '95vw', border: '1px solid rgba(99,102,241,0.3)' }}
              initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div style={{ fontWeight: 800, color: '#fff', fontSize: 16 }}>Document Scanner</div>
                <button onClick={inp.closeCamera} style={{ background: 'none', border: 'none', color: 'rgba(148,163,184,0.7)', cursor: 'pointer' }}><X size={20} /></button>
              </div>
              <div style={{ background: '#000', borderRadius: 16, overflow: 'hidden', aspectRatio: '4/3', position: 'relative' }}>
                {inp.cameraError ? (
                  <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'rgba(148,163,184,0.7)', gap: 12, padding: 24 }}>
                    <Camera size={36} /><span style={{ fontSize: 13, textAlign: 'center' }}>{inp.cameraError}</span>
                  </div>
                ) : <video ref={inp.videoRef} autoPlay playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                <button onClick={inp.closeCamera} style={{ flex: 1, padding: '12px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.1)', background: 'transparent', color: 'rgba(148,163,184,0.7)', cursor: 'pointer', fontWeight: 700 }}>Cancel</button>
                <button onClick={inp.captureAndScan} disabled={!!inp.cameraError} style={{ flex: 2, padding: '12px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', color: '#fff', fontWeight: 800, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <ScanLine size={16} /> Capture & Verify
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

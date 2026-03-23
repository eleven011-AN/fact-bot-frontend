import React from 'react';
import {
  ShieldCheck, Send, FileText, Link as LinkIcon, Camera, X, ScanLine,
  ArrowUpRight, Lock, CheckCircle2, Loader2, Cpu, Globe, Scale,
  Paperclip, Mic, MicOff, History, Bot, AlertTriangle, Clock,
  TrendingUp, Zap, BarChart2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import useInputState from '../hooks/useInputState';
import VerificationReport from '../components/VerificationReport';
import LanguageSelector from '../components/LanguageSelector';
import LiveExamplesFeed from '../components/LiveExamplesFeed';
import { useLang } from '../context/LanguageContext';
import './EvidenceVault.css';

const HISTORY_KEY = 'factcheck_history';
function loadHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); } catch { return []; }
}

function saveToHistory(claim, report) {
  if (!claim || !report) return;
  const claims = report?.claims || [];
  const firstClaim = claims[0];
  const verdict = firstClaim?.verdict || 'Unknown';
  const score = firstClaim?.confidence != null ? firstClaim.confidence : null;
  const items = loadHistory();
  const entry = {
    id: Date.now(),
    claim: claim.slice(0, 300),
    verdict,
    score,
    claimCount: claims.length,
    timestamp: new Date().toISOString(),
  };
  items.unshift(entry);
  if (items.length > 50) items.pop();
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(items)); } catch {}
}

function verdictColor(verdict = '') {
  const v = verdict.toLowerCase();
  if (v.includes('true') || v.includes('accurate') || v.includes('verified')) return '#00ffc8';
  if (v.includes('false') || v.includes('inaccurate') || v.includes('fake')) return '#f87171';
  if (v.includes('mix') || v.includes('partial') || v.includes('mislead')) return '#fbbf24';
  return '#94a3b8';
}

function getStepStatus(status, id) {
  const order = ['extracting', 'searching', 'verifying', 'done'];
  const ci = order.indexOf(status), si = order.indexOf(id);
  if (ci > si) return 'complete';
  if (ci === si) return 'current';
  return 'upcoming';
}

// ─── AI Detector internal logic ───────────────────────────────────────────────
const AI_PHRASES = [
  'in conclusion', 'it is worth noting', 'it is important to note', 'in summary',
  'furthermore', 'moreover', 'as previously mentioned', 'in other words',
  'it is crucial', 'one might argue', 'delve into', 'leverage', 'utilize',
  'navigate', 'embark', 'in the realm of', 'it is essential', 'undoubtedly',
  'seamlessly', 'revolutionary', 'cutting-edge', 'foster', 'paradigm',
];

function analyzeAI(text) {
  if (!text || text.trim().length < 30) return null;
  const lower = text.toLowerCase();
  const words = lower.split(/\s+/).length;
  const sentences = text.split(/[.!?]+/).filter(s => s.trim()).length;
  const avgWordLen = text.replace(/\s/g, '').length / Math.max(words, 1);
  let score = 20;
  AI_PHRASES.forEach(p => { if (lower.includes(p)) score += 6; });
  const avgSentLen = words / Math.max(sentences, 1);
  if (avgSentLen > 18 && avgSentLen < 30) score += 10;
  if (avgWordLen > 5.2) score += 8;
  const passiveMatches = (text.match(/\b(is|are|was|were|be|been|being)\s+\w+ed\b/gi) || []).length;
  score += Math.min(passiveMatches * 3, 12);
  score = Math.min(Math.max(score, 5), 97);
  return score;
}

// ─── Sub-views ────────────────────────────────────────────────────────────────

function HistoryView({ onSelectClaim, refreshTick }) {
  const { t } = useLang();
  const [items, setItems] = React.useState(loadHistory);
  React.useEffect(() => { setItems(loadHistory()); }, [refreshTick]);
  const clearHistory = () => { localStorage.removeItem(HISTORY_KEY); setItems([]); };

  if (items.length === 0) {
    return (
      <motion.div className="ev-tab-view" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="ev-tab-header">
          <History size={20} color="#00ffc8" />
          <span>{t('verificationHistory')}</span>
        </div>
        <div className="ev-empty-state">
          <Clock size={40} style={{ color: 'rgba(0,255,200,0.3)', marginBottom: 16 }} />
          <div className="ev-empty-title">{t('noHistoryYet')}</div>
          <div className="ev-empty-sub">{t('noHistorySub')}</div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div className="ev-tab-view" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
      <div className="ev-tab-header">
        <History size={20} color="#00ffc8" />
        <span>{t('verificationHistory')}</span>
        <button className="ev-clear-btn" onClick={clearHistory}>{t('clearAll')}</button>
      </div>
      <div className="ev-history-list">
        {items.map((item, idx) => (
          <motion.div key={item.id} className="ev-history-item" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.04 }} onClick={() => onSelectClaim?.(item.claim)}>
            <div className="ev-history-item-left">
              <div className="ev-history-verdict" style={{ color: verdictColor(item.verdict) }}>{item.verdict}</div>
              <div className="ev-history-claim">{item.claim}</div>
              <div className="ev-history-time"><Clock size={11} /> {new Date(item.timestamp).toLocaleString()}</div>
            </div>
            {item.score != null && <div className="ev-history-score" style={{ color: verdictColor(item.verdict) }}>{Math.round(item.score * 100)}%</div>}
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

function AIDetectorView() {
  const { t } = useLang();
  const [text, setText] = React.useState('');
  const [result, setResult] = React.useState(null);
  const [analyzing, setAnalyzing] = React.useState(false);

  const analyze = () => {
    if (!text.trim() || text.trim().length < 30) return;
    setAnalyzing(true);
    setResult(null);
    setTimeout(() => {
      const score = analyzeAI(text);
      const label = score >= 70 ? t('likelyAi') : score >= 45 ? t('possiblyAi') : t('likelyHuman');
      setResult({ score, label });
      setAnalyzing(false);
    }, 1400);
  };

  return (
    <motion.div className="ev-tab-view" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
      <div className="ev-tab-header">
        <Bot size={20} color="#00ffc8" />
        <span>{t('aiContentDetector')}</span>
      </div>
      <div className="ev-aidet-desc">{t('aiDetDesc')}</div>
      <textarea className="ev-textarea ev-aidet-textarea" placeholder={t('aiDetPlaceholder')} value={text} onChange={e => { setText(e.target.value); setResult(null); }} rows={6} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 12 }}>
        <span className="ev-aidet-char">{text.length} {t('chars')}</span>
        <button className="ev-submit-btn" style={{ flex: 1 }} disabled={analyzing || text.trim().length < 30} onClick={analyze}>
          {analyzing ? <><div style={{ width: 14, height: 14, border: '2px solid rgba(4,10,20,0.3)', borderTopColor: '#040a14', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} /> {t('analyzing')}</> : <><BarChart2 size={14} /> {t('analyzeText')}</>}
        </button>
      </div>
      <AnimatePresence>
        {result && (
          <motion.div className="ev-aidet-result" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="ev-aidet-label-row">
              <div className="ev-aidet-verdict" style={{ color: result.score >= 70 ? '#f87171' : result.score >= 45 ? '#fbbf24' : '#00ffc8' }}>{result.label}</div>
              <div className="ev-aidet-pct" style={{ color: result.score >= 70 ? '#f87171' : result.score >= 45 ? '#fbbf24' : '#00ffc8' }}>{result.score}%</div>
            </div>
            <div className="ev-aidet-bar-track">
              <motion.div className="ev-aidet-bar-fill" style={{ background: result.score >= 70 ? 'linear-gradient(90deg, #f87171, #ef4444)' : result.score >= 45 ? 'linear-gradient(90deg, #fbbf24, #f59e0b)' : 'linear-gradient(90deg, #00ffc8, #00d4a8)' }} initial={{ width: 0 }} animate={{ width: `${result.score}%` }} transition={{ duration: 0.8 }} />
            </div>
            <div className="ev-aidet-disclaimer"><AlertTriangle size={11} /> {t('disclaimer')}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function EvidenceVault({ status, report, error, onVerify, onReset, theme, setTheme, appearance, onAppearanceChange, accentColor, onAccentChange }) {
  const { t } = useLang();
  const lastClaimRef = React.useRef('');
  const inp = useInputState({ onSubmit: (data) => { lastClaimRef.current = data.value || inp.inputValue; onVerify(data); } });
  const [activeNavTab, setActiveNavTab] = React.useState('home');
  const [historyTick, setHistoryTick] = React.useState(0);
  const isProcessing = status !== 'idle' && status !== 'done';
  const showIdle = status === 'idle' && !error;
  const showReport = status === 'done';

  React.useEffect(() => {
    if (status === 'done' && report) { saveToHistory(lastClaimRef.current, report); setHistoryTick(t => t + 1); }
  }, [status, report]);

  const PIPELINE_STEPS = [
    { id: 'extracting', label: t('extractClaims'), desc: t('extractingClaimsDesc'), Icon: Cpu },
    { id: 'searching',  label: t('searchEvidence'), desc: t('webRetrievalDesc'), Icon: Globe },
    { id: 'verifying',  label: t('verifyTruth'), desc: t('aiVerificationDesc'), Icon: Scale },
  ];

  const VAULT_ITEMS = [
    { type: 'Health Myth',       text: 'Humans use only 10% of their brains.' },
    { type: 'Historical Claim',  text: 'The Great Wall of China is visible from space with the naked eye.' },
    { type: 'Science Fact',      text: 'Water always boils at exactly 100°C regardless of altitude.' },
  ];

  const showInputArea = (activeNavTab === 'home' || activeNavTab === 'verify');

  return (
    <motion.div 
      className="ev-root"
      initial={{ opacity: 0, scale: 0.98, filter: 'blur(5px)' }}
      animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
      exit={{ opacity: 0, scale: 0.98, filter: 'blur(5px)' }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="ev-bg-blob ev-bg-blob-1" /><div className="ev-bg-blob ev-bg-blob-2" /><div className="ev-bg-blob ev-bg-blob-3" /><div className="ev-grid" />
      <input ref={inp.fileInputRef} type="file" accept="image/*,.txt,.md,.csv,.json,.html,.htm,.xml,.log" style={{ display: 'none' }} onChange={inp.handleFileChange} />

      <nav className="ev-nav">
        <div className="ev-nav-inner">
          <div className="ev-nav-brand">
            <div className="ev-nav-logo" style={{ background: 'none', padding: 0, overflow: 'visible' }}>
              <img src="/factbot-logo.png" alt="Fact Bot" style={{ width: 34, height: 34, borderRadius: 9, filter: 'drop-shadow(0 0 7px rgba(0,255,200,0.6))' }} />
            </div>
            <div className="ev-nav-name">Fact<span style={{ background: 'linear-gradient(90deg,#00ffc8,#00d4a8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Bot</span></div>
          </div>
          <div className="ev-nav-tabs">
            {['home', 'verify', 'history', 'ai detector'].map(tab => (
              <button key={tab} className={`ev-nav-tab ${activeNavTab === tab.replace(' ', '') ? 'active' : (activeNavTab==='aidetector' && tab==='ai detector' ? 'active' : '')}`}
                onClick={() => { const target = tab.replace(' ', ''); setActiveNavTab(target); if(target==='home') onReset?.(); }}>
                {t(tab.replace(' ', '')) || tab}
              </button>
            ))}
          </div>
          <LanguageSelector variant="dark" />
        </div>
      </nav>

      <AnimatePresence>
        {activeNavTab === 'history' && <div className="ev-results"><HistoryView refreshTick={historyTick} onSelectClaim={(claim) => { inp.setInputValue(claim); inp.setInputType('text'); setActiveNavTab('verify'); }} /></div>}
        {activeNavTab === 'aidetector' && <div className="ev-results"><AIDetectorView /></div>}
      </AnimatePresence>

      <AnimatePresence>
        {showIdle && showInputArea && (
          <motion.div className="ev-hero" key="hero" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="ev-shield-wrap"><ShieldCheck size={42} color="#00ffc8" strokeWidth={1.5} /></div>
            <h1 className="ev-headline">{t('secureTruth')}<br />{t('exposeLies')}</h1>
            <div className="ev-sub">{t('heroPara')}</div>
          </motion.div>
        )}
      </AnimatePresence>

      {showInputArea && (
        <div className="ev-command" style={{ marginTop: showIdle ? 40 : 28 }}>
          <AnimatePresence>
            {(showIdle || error || !showReport) && (
              <motion.div className="ev-command-card" key="cmd" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <div className="ev-cmd-tabs">
                  <button className={`ev-cmd-tab ${inp.inputType === 'text' ? 'active' : ''}`} onClick={() => inp.setInputType('text')}><FileText size={12} /> {t('rawText')}</button>
                  <button className={`ev-cmd-tab ${inp.inputType === 'url' ? 'active' : ''}`} onClick={() => inp.setInputType('url')}><LinkIcon size={12} /> {t('urlTab')}</button>
                  <button className="ev-cmd-tab" onClick={inp.openCamera}><Camera size={12} /> {t('scanDocument') || 'Scan Document'}</button>
                </div>
                <form onSubmit={inp.handleSubmit}>
                  {inp.inputType === 'text' ? (
                    <textarea className="ev-textarea" value={inp.inputValue} onChange={e => inp.setInputValue(e.target.value)} placeholder={t('inputPlaceholderText')} disabled={isProcessing} />
                  ) : (
                    <div className="ev-url-wrap"><span className="ev-url-icon"><LinkIcon size={15} /></span><input type="text" className="ev-urlinput" value={inp.inputValue} onChange={e => inp.setInputValue(e.target.value)} placeholder={t('inputPlaceholderUrl')} disabled={isProcessing} /></div>
                  )}
                  <div className="ev-actions">
                    <button type="button" className="ev-action-btn" onClick={inp.openCamera} disabled={isProcessing} title={t('scanDocumentTitle')}><Camera size={18} /></button>
                    <button type="button" className="ev-action-btn" onClick={inp.openFilePicker} disabled={isProcessing} title={t('uploadFileTitle')}><Paperclip size={18} /></button>
                    <button type="button" className={`ev-action-btn ev-mic-btn ${inp.isListening ? 'listening' : ''}`} onClick={inp.toggleMic} disabled={isProcessing} title={inp.isListening ? t('micStop') : t('micSpeak')}>{inp.isListening ? <MicOff size={18} /> : <Mic size={18} />}</button>
                    <button type="submit" className="ev-submit-btn" disabled={isProcessing || !inp.inputValue.trim()}>{isProcessing ? <><div style={{ width: 14, height: 14, border: '2px solid rgba(4,10,20,0.3)', borderTopColor: '#040a14', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} /> {t('scanning')}</> : <><Send size={14} /> {t('initiateVerification')}</>}</button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      <AnimatePresence>
        {showIdle && activeNavTab === 'home' && <motion.div className="ev-feed-wrapper" key="feed" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: 0.2 }} style={{ marginTop: 40, width: '100%', maxWidth: '800px', marginInline: 'auto' }}><LiveExamplesFeed onSelect={inp.handleSelectSuggestion} /></motion.div>}
      </AnimatePresence>

      <AnimatePresence>
        {error && showInputArea && <motion.div className="ev-error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><div className="ev-error-inner"><div className="ev-error-label">{t('verificationFailed')}</div><div className="ev-error-text">{error}</div></div></motion.div>}
      </AnimatePresence>

      <AnimatePresence>
        {showIdle && showInputArea && (
          <motion.div className="ev-vault" key="vault" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.1 } }} exit={{ opacity: 0 }}>
            <div className="ev-vault-label">{t('vaultTitle')}</div>
            <div className="ev-vault-grid">
              {VAULT_ITEMS.map((item, i) => (
                <motion.button key={i} className="ev-vault-card" onClick={() => inp.handleSelectSuggestion(item.text)} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
                  <div className="ev-vault-card-top"><div className="ev-vault-type">{item.type}</div><div className="ev-vault-lock"><Lock size={14} /></div></div>
                  <div className="ev-vault-text">{item.text}</div>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isProcessing && showInputArea && (
          <motion.div className="ev-results" key="pipeline" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="ev-pipeline-title">{t('intelSweepActive')}</div>
            <div className="ev-pipeline-steps">
              {PIPELINE_STEPS.map((step, i) => {
                const s = getStepStatus(status, step.id);
                const { Icon } = step;
                return (
                  <motion.div key={step.id} className={`ev-pipeline-step ${s}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                      <div style={{ width: 40, height: 40, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: s === 'current' ? 'rgba(0,255,200,0.15)' : s === 'complete' ? 'rgba(0,255,200,0.1)' : 'rgba(255,255,255,0.03)', color: s === 'upcoming' ? 'rgba(100,116,139,0.4)' : '#00ffc8', boxShadow: s === 'current' ? '0 0 14px rgba(0,255,200,0.3)' : 'none' }}>{s === 'complete' ? <CheckCircle2 size={22} /> : s === 'current' ? <Loader2 size={22} style={{ animation: 'spin 0.8s linear infinite' }} /> : <Icon size={22} />}</div>
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '-0.1px', marginBottom: 3, color: s === 'upcoming' ? 'rgba(100,116,139,0.5)' : s === 'current' ? '#00ffc8' : 'rgba(0,255,200,0.7)' }}>{step.label}</div>
                        <div style={{ fontSize: 11.5, fontWeight: 500, color: s === 'upcoming' ? 'rgba(100,116,139,0.35)' : 'rgba(148,163,184,0.55)' }}>{step.desc}</div>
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
        {showReport && showInputArea && (
          <motion.div className="ev-results" key="report" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <VerificationReport report={report} />
            <div style={{ display: 'flex', justifyContent: 'center' }}><button className="ev-reset-btn" onClick={onReset}><span>{t('runNewDiagnostics')}</span> <ArrowUpRight size={15} /></button></div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="ev-footer">Powered by Gemini Flash • Real-time Web Agents • Evidence Vault v2.0</div>

      <AnimatePresence>
        {inp.showCamera && (
          <motion.div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 9000, display: 'flex', alignItems: 'center', justifyContent: 'center' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div style={{ background: '#070e1c', borderRadius: 24, padding: 24, width: 480, maxWidth: '95vw', border: '1px solid rgba(0,255,200,0.2)', boxShadow: '0 0 40px rgba(0,255,200,0.1)' }} initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}><div style={{ fontWeight: 800, color: '#00ffc8', fontSize: 16 }}>Document Scanner</div><button onClick={inp.closeCamera} style={{ background: 'none', border: 'none', color: 'rgba(148,163,184,0.6)', cursor: 'pointer' }}><X size={20} /></button></div>
              <div style={{ background: '#000', borderRadius: 16, overflow: 'hidden', aspectRatio: '4/3', position: 'relative' }}>{inp.cameraError ? <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'rgba(0,255,200,0.5)', gap: 12, padding: 24 }}><Camera size={36} /><span style={{ fontSize: 13, textAlign: 'center' }}>{inp.cameraError}</span></div> : <video ref={inp.videoRef} autoPlay playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}</div>
              <div style={{ display: 'flex', gap: 10, marginTop: 16 }}><button onClick={inp.closeCamera} style={{ flex: 1, padding: '12px', borderRadius: 12, border: '1px solid rgba(0,255,200,0.15)', background: 'transparent', color: 'rgba(148,163,184,0.6)', cursor: 'pointer', fontWeight: 700 }}>Cancel</button><button onClick={inp.captureAndScan} disabled={!!inp.cameraError} style={{ flex: 2, padding: '12px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg,#00ffc8,#00b894)', color: '#040a14', fontWeight: 900, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><ScanLine size={16} /> Capture & Verify</button></div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

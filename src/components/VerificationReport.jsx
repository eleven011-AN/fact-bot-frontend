import React, { useState, useCallback, useRef } from 'react';
import {
  CheckCircle2, AlertTriangle, XCircle, HelpCircle, ExternalLink, ChevronDown,
  ListChecks, Zap, BarChart2, ShieldCheck, Volume2, VolumeX, Play, Square
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLang } from '../context/LanguageContext';

const API_TTS = 'https://fact-bot-backend.onrender.com/api/tts';

// ─── Verdict Config ────────────────────────────────────────────────────────────
const verdictCfg = {
  'true': {
    gradient: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', glow: 'rgba(16,185,129,0.35)',
    bg: 'rgba(16,185,129,0.07)', border: 'rgba(16,185,129,0.25)',
    badge: 'rgba(16,185,129,0.15)', badgeText: '#6ee7b7', meterColor: '#10b981', label: 'TRUE', Icon: CheckCircle2,
  },
  'false': {
    gradient: 'linear-gradient(135deg, #f43f5e 0%, #dc2626 100%)', glow: 'rgba(244,63,94,0.35)',
    bg: 'rgba(244,63,94,0.07)', border: 'rgba(244,63,94,0.25)',
    badge: 'rgba(244,63,94,0.15)', badgeText: '#fda4af', meterColor: '#f43f5e', label: 'FALSE', Icon: XCircle,
  },
  'partially true': {
    gradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', glow: 'rgba(245,158,11,0.35)',
    bg: 'rgba(245,158,11,0.07)', border: 'rgba(245,158,11,0.25)',
    badge: 'rgba(245,158,11,0.15)', badgeText: '#fcd34d', meterColor: '#f59e0b', label: 'PARTIAL', Icon: AlertTriangle,
  },
  'unverifiable': {
    gradient: 'linear-gradient(135deg, #64748b 0%, #475569 100%)', glow: 'rgba(100,116,139,0.3)',
    bg: 'rgba(100,116,139,0.06)', border: 'rgba(100,116,139,0.2)',
    badge: 'rgba(100,116,139,0.15)', badgeText: '#94a3b8', meterColor: '#64748b', label: 'UNVERIFIABLE', Icon: HelpCircle,
  },
};
function getV(v) { return verdictCfg[(v || '').toLowerCase()] || verdictCfg['unverifiable']; }

// ─── Confidence Meter ─────────────────────────────────────────────────────────
function ConfidenceMeter({ value, color, label }) {
  const pct = Math.round((value || 0) * 100);
  return (
    <div style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <span style={{ fontSize: 11, color: 'rgba(148,163,184,0.8)', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{label}</span>
        <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}
          style={{ fontSize: 13, fontWeight: 800, color }}>{pct}%</motion.span>
      </div>
      <div style={{ height: 6, background: 'rgba(255,255,255,0.06)', borderRadius: 99, overflow: 'hidden' }}>
        <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
          style={{ height: '100%', borderRadius: 99, background: color, boxShadow: `0 0 10px ${color}` }} />
      </div>
    </div>
  );
}

// ─── Summary Bar ──────────────────────────────────────────────────────────────
function SummaryBar({ claims, t }) {
  const total = claims?.length || 0;
  const counts = { true: 0, false: 0, 'partially true': 0, unverifiable: 0 };
  claims?.forEach(c => { const k = (c.verdict || '').toLowerCase(); if (counts[k] !== undefined) counts[k]++; else counts.unverifiable++; });
  const avgConf = total ? Math.round(claims.reduce((s, c) => s + (c.confidence || 0), 0) / total * 100) : 0;
  const stats = [
    { label: t('claims'), value: total, icon: <ListChecks size={16} />, color: '#818cf8' },
    { label: t('verifiedTrue'), value: counts['true'], icon: <CheckCircle2 size={16} />, color: '#10b981' },
    { label: t('debunked'), value: counts['false'], icon: <XCircle size={16} />, color: '#f43f5e' },
    { label: t('avgConfidence'), value: `${avgConf}%`, icon: <BarChart2 size={16} />, color: '#f59e0b' },
  ];
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 32 }}>
      {stats.map((s, i) => (
        <motion.div key={i} initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: '14px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: s.color, opacity: 0.9, marginBottom: 6 }}>
            {s.icon}
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', color: 'rgba(148,163,184,0.7)' }}>{s.label}</span>
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: s.color, lineHeight: 1 }}>{s.value}</div>
        </motion.div>
      ))}
    </div>
  );
}

// ─── Local browser TTS hook (Instant, works offline) ─────────────────
function useLocalTTS(langCode) {
  const [speaking, setSpeaking] = useState(false);
  const [loading, setLoading] = useState(false);

  const speak = useCallback((text) => {
    if (!text) return;
    window.speechSynthesis.cancel();
    setLoading(true);

    setTimeout(() => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = langCode || 'en-US';

      const voices = window.speechSynthesis.getVoices();
      const prefix = utterance.lang.split('-')[0];
      const match = voices.find(v => v.lang.toLowerCase().startsWith(utterance.lang.toLowerCase())) ||
        voices.find(v => v.lang.toLowerCase().startsWith(prefix.toLowerCase()));
      if (match) utterance.voice = match;

      utterance.onstart = () => { setSpeaking(true); setLoading(false); };
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => { setSpeaking(false); setLoading(false); };

      window.speechSynthesis.speak(utterance);
    }, 50);
  }, [langCode]);

  const stop = useCallback(() => {
    window.speechSynthesis.cancel();
    setSpeaking(false);
    setLoading(false);
  }, []);

  return { speak, stop, speaking, loading };
}

// ─── Read Aloud Button ────────────────────────────────────────────────────────
function ReadAloudBtn({ text, langCode, ttsEnabled, t }) {
  const { speak, stop, speaking, loading } = useLocalTTS(langCode);
  if (!ttsEnabled) return null;

  const waveAnim = (
    <div style={{ display: 'flex', alignItems: 'center', gap: '2px', height: '11px', marginRight: '2px' }}>
      <motion.div animate={{ height: ['40%', '100%', '40%'] }} transition={{ repeat: Infinity, duration: 0.8, delay: 0 }} style={{ width: 2, background: 'currentColor', borderRadius: 2 }} />
      <motion.div animate={{ height: ['70%', '100%', '70%'] }} transition={{ repeat: Infinity, duration: 0.8, delay: 0.2 }} style={{ width: 2, background: 'currentColor', borderRadius: 2 }} />
      <motion.div animate={{ height: ['30%', '90%', '30%'] }} transition={{ repeat: Infinity, duration: 0.8, delay: 0.4 }} style={{ width: 2, background: 'currentColor', borderRadius: 2 }} />
    </div>
  );

  return (
    <button
      onClick={(e) => { e.stopPropagation(); speaking ? stop() : speak(text); }}
      disabled={loading}
      title={speaking ? t('stopReading') : t('readBtn')}
      style={{
        display: 'flex', alignItems: 'center', gap: 5,
        background: speaking ? 'rgba(244,63,94,0.15)' : 'rgba(99,102,241,0.12)',
        border: `1px solid ${speaking ? 'rgba(244,63,94,0.3)' : 'rgba(99,102,241,0.2)'}`,
        borderRadius: 8, padding: '5px 10px',
        color: speaking ? '#fda4af' : loading ? '#64748b' : '#818cf8',
        fontWeight: 700, fontSize: 11, cursor: loading ? 'wait' : 'pointer',
        transition: 'all 0.2s', letterSpacing: '0.04em',
      }}
    >
      {loading ? <span style={{ width: 11, height: 11, border: '2px solid #64748b', borderTopColor: '#818cf8', borderRadius: '50%', animation: 'spin 0.6s linear infinite', display: 'inline-block' }} /> : speaking ? waveAnim : <Play size={11} />}
      {loading ? '…' : speaking ? t('stopReading') : t('readBtn')}
    </button>
  );
}

// ─── Main Report ──────────────────────────────────────────────────────────────
export default function VerificationReport({ report }) {
  const { contentLang, t } = useLang();
  const lang = contentLang;
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const { speak, stop, speaking, loading } = useLocalTTS(contentLang.code);

  if (!report) return null;

  const readAll = () => {
    const parts = report.claims?.map((c, i) =>
      `${t('claim')} ${i + 1}: ${c.text}. ${c.verdict}. ${c.explanation}`
    ).join('. ');
    speak(parts || '');
  };

  return (
    <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
      style={{
        background: 'linear-gradient(145deg, #0f172a 0%, #0c1322 100%)',
        borderRadius: 28, border: '1px solid rgba(99,102,241,0.2)',
        boxShadow: '0 32px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.04) inset',
        overflow: 'hidden',
      }}>
      {/* Header */}
      <div style={{
        padding: '28px 32px 24px', borderBottom: '1px solid rgba(255,255,255,0.06)',
        background: 'linear-gradient(135deg, rgba(99,102,241,0.1) 0%, transparent 60%)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 4 }}>
          <div style={{ width: 44, height: 44, borderRadius: 14, background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 24px rgba(99,102,241,0.4)' }}>
            <ShieldCheck size={22} color="#fff" />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ fontSize: 20, fontWeight: 900, color: '#f1f5f9', letterSpacing: '-0.5px' }}>{t('diagnosticReport')}</div>
              <span style={{ fontSize: 11, background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.25)', color: '#818cf8', padding: '3px 9px', borderRadius: 99, fontWeight: 700 }}>
                {lang.flag} {lang.label.split(' ')[0]}
              </span>
            </div>
            <div style={{ fontSize: 13, color: 'rgba(148,163,184,0.7)', marginTop: 2 }}>
              <Zap size={12} style={{ display: 'inline', marginRight: 4, color: '#f59e0b' }} />
              {t('pipelineCompleted')} · {report.claims?.length || 0} {t('claimsProcessed')}
            </div>
          </div>
          {/* TTS controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {ttsEnabled && (
              <button onClick={() => speaking ? stop() : readAll()} disabled={loading}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  background: speaking ? 'rgba(244,63,94,0.15)' : 'rgba(16,185,129,0.12)',
                  border: `1px solid ${speaking ? 'rgba(244,63,94,0.3)' : 'rgba(16,185,129,0.25)'}`,
                  borderRadius: 10, padding: '7px 14px',
                  color: speaking ? '#fda4af' : '#6ee7b7',
                  fontWeight: 700, fontSize: 12, cursor: loading ? 'wait' : 'pointer', transition: 'all 0.2s',
                }}>
                {loading ? <span style={{ width: 13, height: 13, border: '2px solid #6ee7b7', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite', display: 'inline-block' }} /> : speaking ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '3px', height: '13px', marginRight: '2px' }}>
                    <motion.div animate={{ height: ['40%', '100%', '40%'] }} transition={{ repeat: Infinity, duration: 0.8, delay: 0 }} style={{ width: 2, background: 'currentColor', borderRadius: 2 }} />
                    <motion.div animate={{ height: ['70%', '100%', '70%'] }} transition={{ repeat: Infinity, duration: 0.8, delay: 0.2 }} style={{ width: 2, background: 'currentColor', borderRadius: 2 }} />
                    <motion.div animate={{ height: ['30%', '90%', '30%'] }} transition={{ repeat: Infinity, duration: 0.8, delay: 0.4 }} style={{ width: 2, background: 'currentColor', borderRadius: 2 }} />
                  </div>
                ) : <Volume2 size={13} />}
                {loading ? '…' : speaking ? t('stopReading') : t('readAll')}
              </button>
            )}
            <button onClick={() => { setTtsEnabled(!ttsEnabled); stop(); }}
              title={ttsEnabled ? t('ttsOff') : t('ttsOn')}
              style={{
                display: 'flex', alignItems: 'center', gap: 6, borderRadius: 10, padding: '7px 12px',
                background: ttsEnabled ? 'rgba(255,255,255,0.06)' : 'rgba(244,63,94,0.1)',
                border: `1px solid ${ttsEnabled ? 'rgba(255,255,255,0.1)' : 'rgba(244,63,94,0.25)'}`,
                color: ttsEnabled ? 'rgba(148,163,184,0.8)' : '#f87171',
                fontWeight: 700, fontSize: 11, cursor: 'pointer', transition: 'all 0.2s',
              }}>
              {ttsEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
              {ttsEnabled ? t('ttsOn') : t('ttsOff')}
            </button>
          </div>
        </div>
      </div>

      {/* Body */}
      <div style={{ padding: '28px 32px 32px' }}>
        <SummaryBar claims={report.claims} t={t} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {report.claims?.map((claim, i) => (
            <ClaimCard key={i} claim={claim} index={i + 1} delay={i * 0.08} ttsEnabled={ttsEnabled} langCode={contentLang.code} t={t} />
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Claim Card ───────────────────────────────────────────────────────────────
function ClaimCard({ claim, index, delay, ttsEnabled, langCode, t }) {
  const [open, setOpen] = useState(false);
  const v = getV(claim.verdict);
  const { Icon } = v;
  const readText = `${t('claim')} ${index}: ${claim.text}. ${claim.verdict}. ${claim.explanation}`;

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      style={{ borderRadius: 20, border: `1px solid ${v.border}`, background: v.bg, overflow: 'hidden', boxShadow: open ? `0 8px 32px ${v.glow}` : 'none', transition: 'box-shadow 0.3s ease' }}>
      <button onClick={() => setOpen(!open)}
        style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', padding: '18px 20px', display: 'flex', alignItems: 'flex-start', gap: 16, textAlign: 'left' }}>
        <div style={{ width: 44, height: 44, flexShrink: 0, borderRadius: 14, background: v.gradient, boxShadow: `0 6px 20px ${v.glow}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={22} color="#fff" strokeWidth={2.5} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.1em', padding: '3px 9px', borderRadius: 99, textTransform: 'uppercase', background: 'rgba(99,102,241,0.15)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.25)' }}>{t('claim')} {index}</span>
            <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.1em', padding: '3px 9px', borderRadius: 99, textTransform: 'uppercase', background: v.badge, color: v.badgeText }}>{v.label}</span>
            <ReadAloudBtn text={readText} langCode={langCode} ttsEnabled={ttsEnabled} t={t} />
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, color: '#e2e8f0', lineHeight: 1.55 }}>{claim.text}</div>
          <div style={{ marginTop: 12 }}><ConfidenceMeter value={claim.confidence} color={v.meterColor} label={t('confidence')} /></div>
        </div>
        <div style={{ flexShrink: 0, marginTop: 6 }}>
          <motion.div animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.3 }}>
            <ChevronDown size={18} color={v.badgeText} />
          </motion.div>
        </div>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
            <div style={{ borderTop: `1px solid ${v.border}`, padding: '20px 20px 20px 80px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#818cf8', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#818cf8', display: 'inline-block' }} /> {t('aiReasoning')}
                </div>
                <div style={{ fontSize: 13, color: 'rgba(203,213,225,0.85)', lineHeight: 1.65, background: 'rgba(0,0,0,0.2)', borderRadius: 12, padding: '14px 16px', border: '1px solid rgba(255,255,255,0.05)' }}>
                  {claim.explanation}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: v.badgeText, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: v.meterColor, display: 'inline-block' }} /> {t('liveWebEvidence')}
                </div>
                {claim.sources?.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {claim.sources.map((src, si) => (
                      <motion.a key={si} href={src.url} target="_blank" rel="noopener noreferrer"
                        initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: si * 0.07 }}
                        style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 14px', borderRadius: 12, background: 'rgba(0,0,0,0.2)', border: `1px solid ${v.border}`, textDecoration: 'none', transition: 'background 0.2s' }}
                        onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'rgba(0,0,0,0.2)'}>
                        <ExternalLink size={14} color={v.badgeText} style={{ marginTop: 2, flexShrink: 0 }} />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 12, fontWeight: 700, color: '#e2e8f0', marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{src.title || 'External Source'}</div>
                          <div style={{ fontSize: 11, color: 'rgba(148,163,184,0.6)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{src.url}</div>
                        </div>
                      </motion.a>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: 13, color: 'rgba(148,163,184,0.5)', textAlign: 'center', padding: '24px 16px', background: 'rgba(0,0,0,0.2)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.04)' }}>
                    {t('noSources')}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

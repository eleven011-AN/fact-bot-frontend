import React, { useState, useRef, useEffect } from 'react';
import { Languages, ChevronDown, X } from 'lucide-react';
import { LANGUAGES, useLang } from '../context/LanguageContext';

export default function LanguageSelector({ target = 'content' }) {
  const { uiLang, contentLang, chooseUiLang, chooseContentLang } = useLang();
  const lang = target === 'ui' ? uiLang : contentLang;
  const chooseLang = target === 'ui' ? chooseUiLang : chooseContentLang;
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0, openUp: false });
  const wrapRef = useRef(null);

  const handleToggle = () => {
    if (open) { setOpen(false); return; }
    if (wrapRef.current) {
      const rect = wrapRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUp = spaceBelow < 380;
      setDropdownPos({ top: rect.bottom + 8, left: rect.left, openUp, rectTop: rect.top });
    }
    setOpen(true);
  };

  useEffect(() => {
    const handler = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    if (open) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const filtered = search
    ? LANGUAGES.filter(l => l.label.toLowerCase().includes(search.toLowerCase()))
    : LANGUAGES;

  return (
    <div ref={wrapRef} style={{ position: 'relative', display: 'inline-block' }}>
      {/* Trigger button */}
      <button
        onClick={handleToggle}
        style={{
          display: 'flex', alignItems: 'center', gap: 6,
          background: 'rgba(99,102,241,0.15)',
          border: '1px solid rgba(99,102,241,0.3)',
          borderRadius: 10, padding: '6px 12px', cursor: 'pointer',
          color: '#818cf8', fontWeight: 700, fontSize: 13,
          transition: 'all 0.2s', backdropFilter: 'blur(8px)', whiteSpace: 'nowrap',
        }}
        onMouseEnter={e => e.currentTarget.style.background = 'rgba(99,102,241,0.25)'}
        onMouseLeave={e => e.currentTarget.style.background = 'rgba(99,102,241,0.15)'}
      >
        <Languages size={15} />
        {lang.flag} {lang.label.split(' ')[0]}
        <ChevronDown size={13} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
      </button>

      {/* Fixed dropdown — escapes all parent overflow:hidden containers */}
      {open && (
        <div
          style={{
            position: 'fixed',
            top: dropdownPos.openUp ? undefined : dropdownPos.top,
            bottom: dropdownPos.openUp ? (window.innerHeight - dropdownPos.rectTop + 8) : undefined,
            left: dropdownPos.left,
            width: 300,
            maxHeight: 360,
            background: 'rgba(10,14,26,0.99)',
            backdropFilter: 'blur(28px)',
            border: '1px solid rgba(99,102,241,0.3)',
            borderRadius: 18,
            boxShadow: '0 28px 64px rgba(0,0,0,0.7)',
            display: 'flex', flexDirection: 'column',
            overflow: 'hidden',
            zIndex: 99999,
          }}
        >
          {/* Search */}
          <div style={{ padding: '10px 12px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              autoFocus
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search language…"
              style={{ flex: 1, background: 'none', border: 'none', outline: 'none', color: '#e2e8f0', fontSize: 13, fontWeight: 500 }}
            />
            {search && (
              <button onClick={() => setSearch('')} style={{ background: 'none', border: 'none', color: 'rgba(148,163,184,0.6)', cursor: 'pointer', padding: 0 }}>
                <X size={14} />
              </button>
            )}
          </div>

          {/* List */}
          <div className="lang-list-scroll" style={{ overflowY: 'auto', flex: 1 }}>
            {filtered.map(l => (
              <button
                key={l.code}
                onClick={() => { chooseLang(l.code); setOpen(false); setSearch(''); }}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                  padding: '9px 14px',
                  background: l.code === lang.code ? 'rgba(99,102,241,0.2)' : 'none',
                  border: 'none', cursor: 'pointer', textAlign: 'left', transition: 'background 0.15s',
                }}
                onMouseEnter={e => { if (l.code !== lang.code) e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; }}
                onMouseLeave={e => { if (l.code !== lang.code) e.currentTarget.style.background = 'none'; }}
              >
                <span style={{ fontSize: 18 }}>{l.flag}</span>
                <div style={{ fontSize: 13, fontWeight: l.code === lang.code ? 700 : 500, color: l.code === lang.code ? '#818cf8' : '#cbd5e1' }}>
                  {l.label}
                </div>
                {l.code === lang.code && <span style={{ marginLeft: 'auto', fontSize: 11, color: '#818cf8' }}>✓</span>}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

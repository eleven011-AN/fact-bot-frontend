import React from 'react';
import { Target, Zap, Lock } from 'lucide-react';

const themes = [
  { id: 'radar',    Icon: Target, label: 'Truth Radar' },
  { id: 'pipeline', Icon: Zap,    label: 'Pipeline Live' },
  { id: 'vault',    Icon: Lock,   label: 'Evidence Vault' },
];

export default function ThemeSwitcher({ theme, onThemeChange }) {
  return (
    <div style={{
      position: 'fixed',
      bottom: 28,
      right: 28,
      zIndex: 9999,
      display: 'flex',
      flexDirection: 'column',
      gap: 8,
      alignItems: 'center',
    }}>
      <div style={{
        fontSize: 9,
        fontWeight: 800,
        letterSpacing: '0.18em',
        textTransform: 'uppercase',
        color: 'rgba(148,163,184,0.6)',
        marginBottom: 2,
      }}>
        Layout
      </div>
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        background: 'rgba(15,23,42,0.85)',
        border: '1px solid rgba(99,102,241,0.25)',
        borderRadius: 18,
        padding: 8,
        backdropFilter: 'blur(16px)',
        boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
      }}>
        {themes.map(({ id, Icon, label }) => {
          const active = theme === id;
          return (
            <button
              key={id}
              title={label}
              onClick={() => onThemeChange(id)}
              style={{
                width: 40,
                height: 40,
                border: 'none',
                borderRadius: 12,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                background: active
                  ? 'linear-gradient(135deg, #6366f1, #8b5cf6)'
                  : 'transparent',
                color: active ? '#fff' : 'rgba(148,163,184,0.5)',
                boxShadow: active
                  ? '0 4px 16px rgba(99,102,241,0.5)'
                  : 'none',
                transform: active ? 'scale(1.1)' : 'scale(1)',
              }}
            >
              <Icon size={17} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

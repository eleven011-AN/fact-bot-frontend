import React, { useState } from 'react';
import { 
  ArrowLeft, Edit3, Smile, Grid, Briefcase, Sparkles, Heart, 
  Mail, Phone, Sun, Brush, Settings, Mic, Database, Shield, 
  Bug, Info, LogOut, Layout, ChevronDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import LanguageSelector from './LanguageSelector';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LanguageContext';
import './ProfileDrawer.css';

export default function ProfileDrawer({ isOpen, onClose, theme, onThemeChange, appearance, onAppearanceChange, accentColor, onAccentChange, onToast }) {
  const { user, logout } = useAuth();
  const { t } = useLang();
  const [generalExpanded, setGeneralExpanded] = useState(false);
  const [layoutExpanded, setLayoutExpanded] = useState(false);
  const [appearanceExpanded, setAppearanceExpanded] = useState(false);
  const [accentExpanded, setAccentExpanded] = useState(false);

  const mockAction = (actionName) => {
    if (actionName === 'Log Out' && logout) {
      logout();
      return;
    }
    if (onToast) onToast(`${actionName} is currently unavailable in this demo.`);
  };

  const THEMES = [
    { id: 'radar', label: 'Truth Radar' },
    { id: 'pipeline', label: 'Pipeline Live' },
    { id: 'vault', label: 'Evidence Vault' }
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            className="pd-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div 
            className="pd-drawer"
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          >
            {/* Header */}
            <div className="pd-header">
              <button className="pd-back-btn" onClick={onClose}><ArrowLeft size={18} /></button>
              <div className="pd-profile-info">
                <div className="pd-avatar">
                  {user ? user.avatar : 'AR'}
                  <div className="pd-edit-icon"><Edit3 size={10} /></div>
                </div>
                <div className="pd-name">{user ? user.name : 'Unknown User'}</div>
              </div>
            </div>

            {/* Sections */}
            <div style={{ paddingBottom: 40 }}>
              
              <div className="pd-section">
                <div className="pd-section-title">My Fact Bot</div>
                <div className="pd-btn-group">
                  {/* Migrated Layout Switcher (Requested Above Personalization) */}
                  <button className="pd-list-btn" onClick={() => setLayoutExpanded(!layoutExpanded)}>
                    <Layout className="pd-list-icon" size={20} />
                    <div className="pd-list-content">
                      <span>{t('appLayout')}</span>
                      <span className="pd-list-subtitle">{THEMES.find(t_ => t_.id === theme)?.label || 'Truth Radar'}</span>
                    </div>
                    <ChevronDown size={16} className="pd-list-icon" style={{ transform: layoutExpanded ? 'rotate(180deg)' : 'rotate(0)' }} />
                  </button>
                  <AnimatePresence>
                    {layoutExpanded && (
                      <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} style={{ overflow: 'hidden' }}>
                        <div className="pd-submenu" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {THEMES.map(t => (
                            <button 
                              key={t.id}
                              onClick={() => { onThemeChange(t.id); setLayoutExpanded(false); }}
                              style={{
                                padding: '10px 14px', borderRadius: 8, border: 'none',
                                background: theme === t.id ? 'rgba(16,185,129,0.15)' : 'transparent',
                                color: theme === t.id ? '#34d399' : '#a1a1aa',
                                textAlign: 'left', cursor: 'pointer', fontWeight: 600, fontSize: 13
                              }}
                            >
                              {t.label}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <button className="pd-list-btn" onClick={() => mockAction('Personalization')}>
                    <Smile className="pd-list-icon" size={20} />
                    <span>{t('personalization')}</span>
                  </button>
                  <button className="pd-list-btn" onClick={() => mockAction('Apps')}>
                    <Grid className="pd-list-icon" size={20} />
                    <span>{t('apps')}</span>
                  </button>
                </div>
              </div>

              <div className="pd-section">
                <div className="pd-section-title">{t('account')}</div>
                <div className="pd-btn-group">
                  <button className="pd-list-btn" onClick={() => mockAction('Workspace')}>
                    <Briefcase className="pd-list-icon" size={20} />
                    <div className="pd-list-content">
                      <span>{t('workspace')}</span>
                      <span className="pd-list-subtitle">Personal</span>
                    </div>
                  </button>
                  <button className="pd-list-btn" onClick={() => mockAction('Upgrade to Plus')}>
                    <Sparkles className="pd-list-icon" size={20} />
                    <span>{t('upgradePlus')}</span>
                  </button>
                  <button className="pd-list-btn" onClick={() => mockAction('Parental controls')}>
                    <Heart className="pd-list-icon" size={20} />
                    <span>{t('parentalControls')}</span>
                  </button>
                  <button className="pd-list-btn" onClick={() => mockAction('Email Edit')}>
                    <Mail className="pd-list-icon" size={20} />
                    <div className="pd-list-content">
                      <span>{t('email')}</span>
                      <span className="pd-list-subtitle">{user ? user.email : 'None'}</span>
                    </div>
                  </button>
                  <button className="pd-list-btn" onClick={() => mockAction('Phone Edit')}>
                    <Phone className="pd-list-icon" size={20} />
                    <div className="pd-list-content">
                      <span>{t('phoneNumber')}</span>
                      <span className="pd-list-subtitle">+918618605760</span>
                    </div>
                  </button>
                </div>
              </div>

              <div className="pd-section">
                <div className="pd-btn-group">
                  <button className="pd-list-btn" onClick={() => setAppearanceExpanded(!appearanceExpanded)}>
                    <Sun className="pd-list-icon" size={20} />
                    <div className="pd-list-content">
                      <span>{t('appearance')}</span>
                      <span className="pd-list-subtitle" style={{textTransform: 'capitalize'}}>{appearance}</span>
                    </div>
                  </button>
                  <AnimatePresence>
                    {appearanceExpanded && (
                      <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} style={{ overflow: 'hidden' }}>
                        <div className="pd-submenu" style={{ display: 'flex', gap: 8 }}>
                          {['light', 'dark', 'system'].map(mode => (
                            <button 
                              key={mode} onClick={() => onAppearanceChange(mode)} 
                              style={{ 
                                flex: 1, padding: '8px 0', 
                                background: appearance === mode ? 'rgba(99,102,241,0.2)' : 'rgba(255,255,255,0.05)', 
                                border: appearance === mode ? '1px solid #818cf8' : '1px solid transparent', 
                                borderRadius: 8, color: '#fff', fontSize: 13, cursor: 'pointer', textTransform: 'capitalize' 
                              }}
                            >
                              {mode}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <button className="pd-list-btn" onClick={() => setAccentExpanded(!accentExpanded)}>
                    <Brush className="pd-list-icon" size={20} />
                    <div className="pd-list-content">
                      <span>{t('accentColor')}</span>
                      <span className="pd-list-subtitle" style={{textTransform: 'capitalize'}}>{accentColor}</span>
                    </div>
                  </button>
                  <AnimatePresence>
                    {accentExpanded && (
                      <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} style={{ overflow: 'hidden' }}>
                        <div className="pd-submenu" style={{ display: 'flex', gap: 12, justifyContent: 'center', padding: '12px 0' }}>
                          {[
                            { id: 'emerald', color: '#10b981' },
                            { id: 'blue', color: '#3b82f6' },
                            { id: 'rose', color: '#f43f5e' },
                            { id: 'amber', color: '#f59e0b' }
                          ].map(acc => (
                            <button 
                              key={acc.id} 
                              onClick={() => onAccentChange(acc.id)} 
                              style={{ 
                                width: 32, height: 32, borderRadius: '50%', background: acc.color, border: 'none', cursor: 'pointer',
                                boxShadow: accentColor === acc.id ? `0 0 0 3px #0d1117, 0 0 0 5px ${acc.color}` : 'none',
                                transition: 'all 0.2s'
                              }}
                              title={acc.id}
                            />
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  
                  {/* General / Language (Requested feature) */}
                  <button className="pd-list-btn" onClick={() => setGeneralExpanded(!generalExpanded)}>
                    <Settings className="pd-list-icon" size={20} />
                    <span>{t('generalLanguage')}</span>
                    <ChevronDown size={16} className="pd-list-icon" style={{ marginLeft: 'auto', transform: generalExpanded ? 'rotate(180deg)' : 'rotate(0)' }} />
                  </button>
                  <AnimatePresence>
                    {generalExpanded && (
                      <motion.div 
                        initial={{ height: 0, overflow: 'hidden' }} 
                        animate={{ height: 'auto', transitionEnd: { overflow: 'visible' } }} 
                        exit={{ height: 0, overflow: 'hidden' }}
                      >
                        <div className="pd-submenu">
                          <div style={{ marginBottom: 12, fontSize: 12, color: '#a1a1aa' }}>Select App Language:</div>
                          <LanguageSelector target="ui" />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <button className="pd-list-btn" onClick={() => mockAction('Voice Preferences')}>
                    <Mic className="pd-list-icon" size={20} />
                    <span>{t('voice')}</span>
                  </button>
                  <button className="pd-list-btn" onClick={() => mockAction('Data Controls')}>
                    <Database className="pd-list-icon" size={20} />
                    <span>{t('dataControls')}</span>
                  </button>
                  <button className="pd-list-btn" onClick={() => mockAction('Security Settings')}>
                    <Shield className="pd-list-icon" size={20} />
                    <span>{t('security')}</span>
                  </button>
                  <button className="pd-list-btn" onClick={() => mockAction('Report Bug')}>
                    <Bug className="pd-list-icon" size={20} />
                    <span>{t('reportBug')}</span>
                  </button>
                  <button className="pd-list-btn" onClick={() => mockAction('About Fact Bot')}>
                    <Info className="pd-list-icon" size={20} />
                    <span>{t('about')}</span>
                  </button>
                </div>
              </div>

              <div className="pd-section">
                <div className="pd-btn-group">
                  <button className="pd-list-btn pd-btn-danger" onClick={() => mockAction('Log Out')}>
                    <LogOut className="pd-list-icon" size={20} />
                    <span>{t('logout')}</span>
                  </button>
                </div>
              </div>

            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

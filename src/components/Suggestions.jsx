import React from 'react';
import { Flame, Compass, Zap, MoveRight } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Suggestions({ onSelect }) {
  const items = [
    { label: 'Common Myth', text: 'Humans use only 10% of their brains.', icon: <Flame size={18} color="#f43f5e" /> },
    { label: 'Historical Claim', text: 'The Great Wall of China is visible from space with the naked eye.', icon: <Compass size={18} color="#6366f1" /> },
    { label: 'Science Fact', text: 'Water always boils at exactly 100°C regardless of altitude.', icon: <Zap size={18} color="#f59e0b" /> },
  ];

  return (
    <div className="suggestions-root">
      <motion.div className="suggestions-header" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="suggestions-badge">Fact Checker Engine</div>
        <h2 className="suggestions-title">Discover the Truth.</h2>
        <p className="suggestions-sub">Let our autonomous agents search the live web for you. Paste an article to the left, or try a recommended search below.</p>
      </motion.div>

      <motion.div className="suggestions-grid" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        {items.map((item, i) => (
          <motion.button key={i} className="suggestion-card" onClick={() => onSelect(item.text)}
            whileHover={{ y: -6 }} whileTap={{ scale: 0.98 }}>
            <div className="suggestion-card-top">
              <div className="suggestion-icon">{item.icon}</div>
              <div className="suggestion-arrow"><MoveRight size={14} /></div>
            </div>
            <div className="suggestion-label">{item.label}</div>
            <p className="suggestion-text">{item.text}</p>
          </motion.button>
        ))}
      </motion.div>
    </div>
  );
}

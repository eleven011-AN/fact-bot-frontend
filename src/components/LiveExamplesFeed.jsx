import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, User, ArrowRight, Loader2, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import './LiveExamplesFeed.css';

import { useLang } from '../context/LanguageContext';

const CATEGORIES = ["Top Stories", "Politics", "World News", "Sports", "Odd"];
const CAT_I18N = { "Top Stories": "topStories", "Politics": "politics", "World News": "worldNews", "Sports": "sports", "Odd": "odd" };

export default function LiveExamplesFeed({ onSelect }) {
  const { contentLang, t } = useLang();
  const [activeCat, setActiveCat] = useState("Top Stories");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchNews = async (category, background = false) => {
    if (!background) setLoading(true);
    else setIsRefreshing(true);

    try {
      const url = `https://fact-bot-backend.onrender.com/api/news?category=${encodeURIComponent(category)}&lang=${contentLang.code}`;
      const res = await fetch(url);
      const data = await res.json();
      setItems(data.articles || []);
    } catch (err) {
      console.error("Failed to fetch news:", err);
    } finally {
      if (!background) setLoading(false);
      else setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchNews(activeCat);
  }, [activeCat, contentLang.code]);

  // Auto-refresh every 5 minutes
  useEffect(() => {
    const timer = setInterval(() => {
      fetchNews(activeCat, true);
    }, 300000);
    return () => clearInterval(timer);
  }, [activeCat, contentLang.code]);

  const featured = items[0];
  const listItems = items.slice(1, 4);

  return (
    <div className="live-feed-container">

      {/* Category Tabs */}
      <div className="live-feed-cats">
        {CATEGORIES.map(c => (
          <button
            key={c}
            className={`live-feed-cat-btn ${activeCat === c ? 'active' : ''}`}
            onClick={() => setActiveCat(c)}
          >
            {t(CAT_I18N[c]) === CAT_I18N[c] || !t(CAT_I18N[c]) ? c : t(CAT_I18N[c])}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: '#f1f5f9', display: 'flex', alignItems: 'center', gap: 8 }}>
          Live Headlines
          {isRefreshing && <RefreshCw size={14} className="animate-spin" color="#6366f1" />}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#f59e0b', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#f59e0b', animation: 'pulse 2s infinite' }} />
          Live
        </div>
      </div>

      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}
          >
            <Loader2 className="animate-spin" size={32} color="#6366f1" />
          </motion.div>
        ) : (
          <motion.div
            key={activeCat}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {/* Featured Block (Top) */}
            {featured && (
              <div className="live-feed-featured-section">
                <div className="featured-header">
                  <div className="featured-category">{t(CAT_I18N[featured.category]) === CAT_I18N[featured.category] || !t(CAT_I18N[featured.category]) ? featured.category : t(CAT_I18N[featured.category])}</div>
                  <div className="featured-arrows">
                    <button className="arrow-btn"><ChevronLeft size={20} /></button>
                    <button className="arrow-btn"><ChevronRight size={20} /></button>
                  </div>
                </div>

                <motion.button
                  className="featured-card"
                  onClick={() => onSelect(featured.textToVerify)}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <img src={featured.image} alt="Featured" className="featured-bg" />
                  <div className="featured-overlay" />

                  <div className="featured-content-box">
                    <h3 className="featured-title">{featured.title}</h3>
                    <div className="featured-meta">
                      <span>Written by: {featured.author}</span>
                      <br />
                      <span style={{ color: 'rgba(255,255,255,0.6)', marginTop: 4, display: 'inline-block' }}>{featured.date}</span>
                    </div>
                  </div>
                </motion.button>
              </div>
            )}

            {/* List Feed (Bottom) */}
            {listItems.length > 0 && (
              <div className="live-feed-list" style={{ marginTop: 24 }}>
                {listItems.map((item, i) => (
                  <motion.button
                    key={item.title}
                    className="live-feed-item"
                    onClick={() => onSelect(item.textToVerify)}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * i }}
                  >
                    <div className="live-feed-item-img">
                      <img src={item.image} alt="" />
                    </div>
                    <div className="live-feed-item-content">
                      <h4 className="live-feed-item-title">{item.title}</h4>
                      <div className="live-feed-item-meta">
                        <User size={12} /> {item.author}
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            )}

            {listItems.length > 0 && (
              <button className="view-all-btn" style={{ marginTop: 16 }}>
                View All in {activeCat} <ArrowRight size={16} />
              </button>
            )}

          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

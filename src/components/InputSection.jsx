import React, { useState, useRef } from 'react';
import { Send, FileText, Link as LinkIcon, BotMessageSquare, Camera, X, ScanLine } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

export default function InputSection({ onSubmit, isLoading, initialValue }) {
  const [inputType, setInputType] = useState('text');
  const [inputValue, setInputValue] = useState(initialValue || '');
  const [showCamera, setShowCamera] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    onSubmit({ type: inputType, value: inputValue });
  };

  const openCamera = async () => {
    setCameraError(null);
    setShowCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      const assignStream = () => {
        if (videoRef.current) videoRef.current.srcObject = stream;
        else if (streamRef.current === stream) setTimeout(assignStream, 50);
      };
      setTimeout(assignStream, 10);
    } catch (e) {
      setCameraError("Camera access denied. Please allow camera permissions.");
    }
  };

  const closeCamera = () => {
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
    setShowCamera(false);
    setScanning(false);
    setCameraError(null);
  };

  const captureAndScan = () => {
    setScanning(true);
    const canvas = document.createElement('canvas');
    if (!videoRef.current) return;
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d').drawImage(videoRef.current, 0, 0);
    closeCamera();
    onSubmit({ type: 'url', value: canvas.toDataURL('image/jpeg') });
  };

  return (
    <>
      {/* Agent intro card */}
      <div className="agent-card">
        <div className="agent-card-glow" />
        <div className="agent-card-header">
          <div className="agent-icon"><BotMessageSquare size={20} color="#fff" /></div>
          <div>
            <div className="agent-title">Verification Assistant</div>
            <div className="agent-status">
              <span className="status-dot" />
              <span className="status-text">Live • Agents Ready</span>
            </div>
          </div>
        </div>
        <p className="agent-desc">Paste a complex claim, a paragraph, or a news URL — or scan a physical document with your camera. Our agents retrieve live evidence.</p>
      </div>

      {/* Tab toggle */}
      <div className="type-toggle">
        <button className={`toggle-btn ${inputType === 'text' ? 'active' : ''}`} onClick={() => setInputType('text')}>
          <FileText size={13} /><span>Raw Text</span>
        </button>
        <button className={`toggle-btn ${inputType === 'url' ? 'active' : ''}`} onClick={() => setInputType('url')}>
          <LinkIcon size={13} /><span>URL</span>
        </button>
      </div>

      {/* Input form */}
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
        {inputType === 'text' ? (
          <textarea
            className="input-textarea"
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            placeholder="Paste article text or type a claim..."
            disabled={isLoading}
          />
        ) : (
          <div className="input-url-wrap">
            <span className="input-url-icon"><LinkIcon size={16} /></span>
            <input
              type="text"
              className="input-url"
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              placeholder="https://news-article-url.com"
              disabled={isLoading}
            />
          </div>
        )}

        <div className="action-row">
          <button type="button" className="camera-btn" onClick={openCamera} disabled={isLoading} title="Scan physical document">
            <Camera size={20} />
          </button>
          <button type="submit" className="submit-btn" disabled={isLoading || !inputValue.trim()}>
            {isLoading ? <><div className="spinner" /><span>Processing...</span></> : <><Send size={15} /><span>Verify Claim</span></>}
          </button>
        </div>
      </form>

      {/* Camera Modal */}
      <AnimatePresence>
        {showCamera && (
          <motion.div className="camera-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="camera-modal" initial={{ scale: 0.9, y: 24 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 24 }}>
              
              <div className="camera-modal-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ padding: 10, borderRadius: 14, background: 'linear-gradient(135deg,#7c3aed,#6366f1)', display:'flex', alignItems:'center' }}>
                    <ScanLine size={18} color="#fff" />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, color: '#fff', fontSize: 15 }}>Document Scanner</div>
                    <div style={{ fontSize: 11, color: 'rgba(148,163,184,0.7)', marginTop: 2 }}>Point camera at text to scan</div>
                  </div>
                </div>
                <button className="camera-modal-close" onClick={closeCamera}><X size={20} /></button>
              </div>

              <div className="camera-video-wrap">
                {cameraError ? (
                  <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'rgba(148,163,184,0.7)', gap: 12, padding: 24, textAlign: 'center' }}>
                    <Camera size={36} />
                    <span style={{ fontSize: 13 }}>{cameraError}</span>
                  </div>
                ) : (
                  <>
                    <video ref={videoRef} autoPlay playsInline />
                    <div className="scan-frame">
                      <div className="scan-corner tl" />
                      <div className="scan-corner tr" />
                      <div className="scan-corner bl" />
                      <div className="scan-corner br" />
                      <div className="scan-line" />
                    </div>
                  </>
                )}
              </div>

              <div className="camera-modal-footer">
                <button className="camera-cancel-btn" onClick={closeCamera}>Cancel</button>
                <button className="camera-capture-btn" onClick={captureAndScan} disabled={!!cameraError || scanning}>
                  {scanning ? <div className="spinner" /> : <ScanLine size={16} />}
                  <span>{scanning ? 'Processing...' : 'Capture & Verify'}</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

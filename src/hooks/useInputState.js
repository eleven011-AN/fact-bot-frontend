import { useState, useRef, useEffect } from 'react';
import { useLang } from '../context/LanguageContext';

export default function useInputState({ onSubmit, initialValue = '' }) {
  const { contentLang } = useLang();
  const [inputType, setInputType] = useState('text');
  const [inputValue, setInputValue] = useState(initialValue);

  // Camera
  const [showCamera, setShowCamera] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // Mic / Speech Recognition
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);

  // File upload
  const fileInputRef = useRef(null);

  // ─── Camera ───────────────────────────────────────────────
  const handleSubmit = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!inputValue.trim()) return;
    onSubmit({ type: inputType, value: inputValue });
  };

  const handleSelectSuggestion = (text) => {
    onSubmit({ type: 'text', value: text });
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
    } catch {
      setCameraError('Camera access denied. Please allow camera permissions.');
    }
  };

  const closeCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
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

  // ─── File Upload ───────────────────────────────────────────
  const openFilePicker = () => {
    if (fileInputRef.current) fileInputRef.current.click();
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (file.type.startsWith('image/')) {
      // ── Compress + resize before sending to backend ──────────────────
      const reader = new FileReader();
      reader.onload = (evt) => {
        const img = new Image();
        img.onload = () => {
          // Resize: cap longest side at 1200px to keep payload small
          const MAX = 1200;
          let { width: w, height: h } = img;
          if (w > MAX || h > MAX) {
            if (w > h) { h = Math.round(h * MAX / w); w = MAX; }
            else       { w = Math.round(w * MAX / h); h = MAX; }
          }
          const canvas = document.createElement('canvas');
          canvas.width  = w;
          canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          // Encode as JPEG at 82% quality — good balance of size vs detail
          const compressed = canvas.toDataURL('image/jpeg', 0.82);
          setInputType('image');
          setInputValue(compressed);
          // Auto-submit so the user doesn't have to click Verify separately
          onSubmit({ type: 'image', value: compressed });
        };
        img.src = evt.target.result;
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = (evt) => {
        setInputType('text');
        setInputValue(evt.target.result);
      };
      reader.readAsText(file);
    }
  };

  // ─── Mic / Speech Recognition ─────────────────────────────
  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = contentLang.bcp || 'en-IN'; // use selected language

    let finalTranscript = '';

    rec.onstart = () => setIsListening(true);
    rec.onend = () => setIsListening(false);

    rec.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += t + ' ';
        } else {
          interim += t;
        }
      }
      setInputValue(finalTranscript + interim);
      setInputType('text');
    };

    rec.onerror = () => {
      setIsListening(false);
    };

    recognitionRef.current = rec;

    return () => {
      try { rec.stop(); } catch {}
    };
  }, []);

  const toggleMic = () => {
    const rec = recognitionRef.current;
    if (!rec) {
      alert('Speech recognition is not supported in this browser. Try Chrome or Edge.');
      return;
    }
    if (isListening) {
      rec.stop();
    } else {
      setInputValue('');
      rec.start();
    }
  };

  return {
    inputType, setInputType,
    inputValue, setInputValue,
    // camera
    showCamera, cameraError, scanning,
    videoRef,
    handleSubmit, handleSelectSuggestion,
    openCamera, closeCamera, captureAndScan,
    // file
    fileInputRef,
    openFilePicker,
    handleFileChange,
    // mic
    isListening,
    toggleMic,
  };
}

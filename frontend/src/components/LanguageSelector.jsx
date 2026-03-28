import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Globe, ChevronDown, Check } from 'lucide-react';

const LANGUAGES = [
  { code: 'en', name: 'English', native: 'English' },
  { code: 'hi', name: 'Hindi', native: 'हिंदी' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు' },
  { code: 'mr', name: 'Marathi', native: 'मराठी' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்' },
];

export default function LanguageSelector({ value = 'en', onChange }) {
  const [open, setOpen] = useState(false);
  const [rect, setRect] = useState(null);
  const btnRef = useRef(null);

  const selected = LANGUAGES.find(l => l.code === value) || LANGUAGES[0];

  // Recalculate position whenever dropdown opens
  const handleToggle = () => {
    if (btnRef.current) {
      setRect(btnRef.current.getBoundingClientRect());
    }
    setOpen(prev => !prev);
  };

  // Close on outside click or scroll
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    document.addEventListener('mousedown', close);
    window.addEventListener('scroll', close, true);
    return () => {
      document.removeEventListener('mousedown', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [open]);

  const dropdown = open && rect ? createPortal(
    <div
      onMouseDown={e => e.stopPropagation()} // prevent closing when clicking inside
      style={{
        position: 'fixed',
        top: rect.bottom + 6,
        left: rect.left,
        minWidth: Math.max(rect.width, 170),
        zIndex: 99999,
        backgroundColor: '#1a1935',
        border: '1px solid #2d2b52',
        borderRadius: '12px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.7)',
        overflow: 'hidden',
      }}
    >
      {LANGUAGES.map(lang => (
        <button
          key={lang.code}
          type="button"
          onClick={() => { onChange && onChange(lang.code); setOpen(false); }}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 16px',
            fontSize: '14px',
            cursor: 'pointer',
            border: 'none',
            background: lang.code === value ? '#151325' : 'transparent',
            color: lang.code === value ? '#d4a843' : '#f3f2ff',
            textAlign: 'left',
          }}
          onMouseEnter={e => { if (lang.code !== value) e.currentTarget.style.background = '#151325'; }}
          onMouseLeave={e => { if (lang.code !== value) e.currentTarget.style.background = 'transparent'; }}
        >
          <span>
            <span style={{ fontWeight: 500 }}>{lang.native}</span>
            <span style={{ color: '#8e8bba', fontSize: '12px', marginLeft: '8px' }}>{lang.name}</span>
          </span>
          {lang.code === value && <Check size={14} style={{ color: '#d4a843' }} />}
        </button>
      ))}
    </div>,
    document.body
  ) : null;

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={handleToggle}
        className="flex items-center gap-2 bg-legal-surface border border-legal-border hover:border-gold-500/50 text-legal-text rounded-lg px-3 py-2.5 text-sm transition-colors whitespace-nowrap"
      >
        <Globe size={15} className="text-gold-400 flex-shrink-0" />
        <span>{selected.native}</span>
        <ChevronDown size={14} className={`text-legal-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {dropdown}
    </>
  );
}

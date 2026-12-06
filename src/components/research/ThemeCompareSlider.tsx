import React, { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

interface ThemeCompareSliderProps {
  theme: 'light' | 'dark';
  onChange: (next: 'light' | 'dark') => void;
  size?: 'hero' | 'compact';
}

const LIGHT_REST = 82;
const DARK_REST = 18;

/**
 * Bencho image-compare style drag/flick split slider for switching
 * between Archival Light and Obsidian Dark modes.
 */
export const ThemeCompareSlider: React.FC<ThemeCompareSliderProps> = ({
  theme,
  onChange,
  size = 'hero',
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const startXRef = useRef(0);
  const movedRef = useRef(false);
  const lastXRef = useRef(0);
  const lastTimeRef = useRef(0);
  const velocityRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);

  const restPos = theme === 'light' ? LIGHT_REST : DARK_REST;
  const rawPct = useMotionValue(restPos);
  const smoothPct = useSpring(rawPct, { stiffness: 420, damping: 34, mass: 0.7 });
  const clipRight = useTransform(smoothPct, (v) => `inset(0 ${Math.max(0, Math.min(100, 100 - v))}% 0 0)`);
  const leftStyle = useTransform(smoothPct, (v) => `${Math.max(4, Math.min(96, v))}%`);

  useEffect(() => {
    if (!draggingRef.current) {
      rawPct.set(theme === 'light' ? LIGHT_REST : DARK_REST);
    }
  }, [theme, rawPct]);

  const pctFromClientX = (clientX: number): number => {
    const el = trackRef.current;
    if (!el) return restPos;
    const rect = el.getBoundingClientRect();
    const ratio = (clientX - rect.left) / Math.max(1, rect.width);
    return Math.max(0, Math.min(100, ratio * 100));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    setIsDragging(true);
    startXRef.current = e.clientX;
    lastXRef.current = e.clientX;
    lastTimeRef.current = performance.now();
    velocityRef.current = 0;
    movedRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    if (Math.abs(e.clientX - startXRef.current) > 4) {
      movedRef.current = true;
    }
    const now = performance.now();
    const dt = Math.max(1, now - lastTimeRef.current);
    velocityRef.current = (e.clientX - lastXRef.current) / dt;
    lastXRef.current = e.clientX;
    lastTimeRef.current = now;

    const pct = pctFromClientX(e.clientX);
    rawPct.set(pct);

    const previewTheme: 'light' | 'dark' = pct >= 50 ? 'light' : 'dark';
    if (previewTheme !== theme) {
      onChange(previewTheme);
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }

    if (!movedRef.current) {
      const next: 'light' | 'dark' = theme === 'light' ? 'dark' : 'light';
      onChange(next);
      rawPct.set(next === 'light' ? LIGHT_REST : DARK_REST);
      return;
    }

    const pct = pctFromClientX(e.clientX);
    const v = velocityRef.current;
    let next: 'light' | 'dark' = pct >= 50 ? 'light' : 'dark';
    if (Math.abs(v) > 0.35) {
      next = v > 0 ? 'light' : 'dark';
    }
    onChange(next);
    rawPct.set(next === 'light' ? LIGHT_REST : DARK_REST);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onChange('dark');
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      onChange('light');
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onChange(theme === 'light' ? 'dark' : 'light');
    }
  };

  const isHero = size === 'hero';

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label="Drag or click to compare Archival Light and Obsidian Dark mode"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={theme === 'light' ? 100 : 0}
      aria-valuetext={theme === 'light' ? 'Archival Light' : 'Obsidian Dark'}
      title="Drag or flick to compare Light / Dark mode"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onKeyDown={handleKeyDown}
      className={`relative select-none touch-none overflow-hidden cursor-ew-resize border border-hairline shadow-sm transition-shadow focus:outline-none focus:ring-2 focus:ring-[#E42B1A]/40 ${
        isHero ? 'w-[152px] h-[36px] rounded-full' : 'w-[118px] h-[28px] rounded-md'
      } ${isDragging ? 'ring-2 ring-[#E42B1A]/35 shadow-md' : 'hover:shadow-md'}`}
    >
      {/* Base Layer: Obsidian Dark */}
      <div
        className="absolute inset-0 flex items-center justify-end px-2.5"
        style={{
          backgroundColor: '#0D0D10',
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.12) 0.75px, transparent 0.75px)',
          backgroundSize: '8px 8px',
        }}
      >
        <span
          className={`font-mono font-bold uppercase tracking-wider text-[#F4F4F5] flex items-center gap-1 ${
            isHero ? 'text-[9.5px]' : 'text-[8.5px]'
          }`}
        >
          <span>DARK</span>
          <span className="text-[#E42B1A]">☾</span>
        </span>
      </div>

      {/* Clipped Overlay Layer: Archival Light */}
      <motion.div
        className="absolute inset-0 flex items-center justify-start px-2.5"
        style={{
          clipPath: clipRight,
          backgroundColor: '#F5F2EB',
          backgroundImage:
            'radial-gradient(rgba(17,17,17,0.11) 0.75px, transparent 0.75px)',
          backgroundSize: '8px 8px',
        }}
      >
        <span
          className={`font-mono font-bold uppercase tracking-wider text-[#111111] flex items-center gap-1 ${
            isHero ? 'text-[9.5px]' : 'text-[8.5px]'
          }`}
        >
          <span className="text-[#E42B1A]">☀</span>
          <span>LIGHT</span>
        </span>
      </motion.div>

      {/* Bencho Split Divider Line & Tactile Thumb */}
      <motion.div
        className="absolute top-0 bottom-0 -translate-x-1/2 pointer-events-none flex items-center justify-center"
        style={{ left: leftStyle }}
      >
        <div
          className="w-[1.5px] h-full"
          style={{
            background:
              'linear-gradient(180deg, rgba(228,43,26,0.65) 0%, #E42B1A 50%, rgba(228,43,26,0.65) 100%)',
          }}
        />
        <div
          className={`absolute flex items-center justify-center rounded-full border border-white/80 bg-[#111111] text-white shadow-md transition-transform duration-150 ${
            isHero ? 'w-[18px] h-[18px]' : 'w-[14px] h-[14px]'
          } ${isDragging ? 'scale-115 bg-[#E42B1A]' : ''}`}
        >
          <svg
            viewBox="0 0 12 12"
            className={isHero ? 'w-2.5 h-2.5' : 'w-2 h-2'}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          >
            <path d="M4.2 3L2 6l2.2 3M7.8 3L10 6l-2.2 3" />
          </svg>
        </div>
      </motion.div>
    </div>
  );
};

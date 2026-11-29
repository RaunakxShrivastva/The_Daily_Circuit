import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  CURATED_TECH_CHANNELS,
  ALL_TECH_REELS,
  type TechReelItem,
} from '../../data/techReels';

interface TechReelsStageProps {
  onBackToHome?: () => void;
  onViewChange?: (mode: '3d' | 'miranda' | 'reels' | 'research') => void;
}

function fmtTime(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}

function sendYTCommand(iframe: HTMLIFrameElement | null | undefined, func: string, args: any = '') {
  if (!iframe?.contentWindow) return;
  try {
    iframe.contentWindow.postMessage(
      JSON.stringify({ event: 'command', func, args }),
      '*'
    );
  } catch {
    // ignore cross-origin postMessage errors
  }
}

export function TechReelsStage({ onBackToHome, onViewChange }: TechReelsStageProps) {
  const [activeChannel, setActiveChannel] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeReelId, setActiveReelId] = useState<string>(ALL_TECH_REELS[0].id);
  const [savedIds, setSavedIds] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem('dc_saved_reels');
      return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch {
      return new Set();
    }
  });
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(18.0);
  const [leftOpen, setLeftOpen] = useState<boolean>(true);
  const [rightOpen, setRightOpen] = useState<boolean>(true);
  const [showShortcuts, setShowShortcuts] = useState<boolean>(false);
  const [showBroadsheetModal, setShowBroadsheetModal] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [discFlash, setDiscFlash] = useState<boolean>(false);
  const [reelAnimDir, setReelAnimDir] = useState<'up' | 'down' | null>(null);
  const [showMobileSearch, setShowMobileSearch] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playerRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const scrubberTrackRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement | null>(null);
  const isScrubbingRef = useRef<boolean>(false);
  const toastTimerRef = useRef<any>(null);

  // Sync saved to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('dc_saved_reels', JSON.stringify(Array.from(savedIds)));
    } catch {}
  }, [savedIds]);

  // Handle screen resize defaults
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) setLeftOpen(false);
      else setLeftOpen(true);
      if (window.innerWidth < 1280) setRightOpen(false);
      else setRightOpen(true);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Listen for search dispatched from Dynamic Notch Navbar
  useEffect(() => {
    const handleReelsSearch = (e: Event) => {
      const q = (e as CustomEvent).detail;
      if (typeof q === 'string') {
        setSearchQuery(q);
      }
    };
    window.addEventListener('daily-circuit:reels-search', handleReelsSearch);
    return () => window.removeEventListener('daily-circuit:reels-search', handleReelsSearch);
  }, []);

  // Filtered Reels
  const filteredReels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_TECH_REELS.filter((r) => {
      if (activeChannel === 'saved' && !savedIds.has(r.id)) return false;
      if (activeChannel !== 'all' && activeChannel !== 'saved' && r.channelId !== activeChannel) return false;
      if (q) {
        return (
          r.title.toLowerCase().includes(q) ||
          r.channelName.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q) ||
          r.summary.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activeChannel, savedIds, searchQuery]);

  // Active Reel
  const activeReel = useMemo(() => {
    if (filteredReels.length === 0) return null;
    const found = filteredReels.find((r) => r.id === activeReelId);
    return found || filteredReels[0];
  }, [filteredReels, activeReelId]);

  // Active Channel Meta for authentic profile picture & branding
  const activeChannelMeta = useMemo(() => {
    if (!activeReel) return null;
    return CURATED_TECH_CHANNELS.find((c) => c.id === activeReel.channelId);
  }, [activeReel]);

  // Keep activeReelId valid
  useEffect(() => {
    if (filteredReels.length > 0 && !filteredReels.some((r) => r.id === activeReelId)) {
      setActiveReelId(filteredReels[0].id);
      setCurrentTime(0);
    }
  }, [filteredReels, activeReelId]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), 2200);
  }, []);

  const triggerDiscFlash = useCallback(() => {
    setDiscFlash(true);
    setTimeout(() => setDiscFlash(false), 480);
  }, []);

  const togglePlay = useCallback(() => {
    setIsPlaying((p) => {
      const next = !p;
      triggerDiscFlash();
      if (iframeRef.current) {
        sendYTCommand(iframeRef.current, next ? 'playVideo' : 'pauseVideo');
      }
      return next;
    });
  }, [triggerDiscFlash]);

  const toggleMute = useCallback(() => {
    setIsMuted((m) => {
      const next = !m;
      showToast(next ? 'Audio muted' : 'Audio unmuted');
      if (iframeRef.current) {
        sendYTCommand(iframeRef.current, next ? 'mute' : 'unMute');
      }
      return next;
    });
  }, [showToast]);

  const toggleSave = useCallback(() => {
    if (!activeReel) return;
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(activeReel.id)) {
        next.delete(activeReel.id);
        showToast('Removed from Saved Reels');
      } else {
        next.add(activeReel.id);
        showToast('Saved to bookmarks');
      }
      return next;
    });
  }, [activeReel, showToast]);

  const stepReel = useCallback((delta: number) => {
    if (filteredReels.length <= 1) return;
    const idx = filteredReels.findIndex((r) => r.id === activeReel?.id);
    const nextIdx = (idx + delta + filteredReels.length) % filteredReels.length;
    setActiveReelId(filteredReels[nextIdx].id);
    setCurrentTime(0);
    setIsPlaying(true);
    setReelAnimDir(delta > 0 ? 'down' : 'up');
    setTimeout(() => setReelAnimDir(null), 300);
  }, [filteredReels, activeReel]);

  const shareCurrent = useCallback(() => {
    if (!activeReel) return;
    const text = `${activeReel.title} — ${activeReel.channelName} (${activeReel.youtubeUrl})`;
    try {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(text);
        showToast('Reel link copied to clipboard');
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showToast('Reel link copied to clipboard');
      }
    } catch {
      showToast('Ready to share');
    }
  }, [activeReel, showToast]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      const isInput = tag === 'input' || tag === 'textarea';

      if (e.key === 'Escape') {
        setShowShortcuts(false);
        if (isInput) (document.activeElement as HTMLElement)?.blur();
        return;
      }
      if (isInput) return;

      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === '?') {
        e.preventDefault();
        setShowShortcuts((s) => !s);
      } else if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        stepReel(1);
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        stepReel(-1);
      } else if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key.toLowerCase() === 'm') {
        toggleMute();
      } else if (e.key.toLowerCase() === 's') {
        toggleSave();
      } else if (e.key === '[') {
        setLeftOpen((o) => !o);
      } else if (e.key === ']') {
        setRightOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [stepReel, togglePlay, toggleMute, toggleSave]);

  // Wheel and Swipe Navigation
  useEffect(() => {
    let lastWheel = 0;
    const playerEl = playerRef.current;
    if (!playerEl) return;

    const handleWheel = (e: WheelEvent) => {
      const now = performance.now();
      if (now - lastWheel < 420) return;
      if (Math.abs(e.deltaY) > 28) {
        lastWheel = now;
        stepReel(e.deltaY > 0 ? 1 : -1);
      }
    };

    playerEl.addEventListener('wheel', handleWheel, { passive: true });
    return () => playerEl.removeEventListener('wheel', handleWheel);
  }, [stepReel]);

  // Touch Swipe
  useEffect(() => {
    const playerEl = playerRef.current;
    if (!playerEl) return;
    let touchY0 = 0;

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches[0]) touchY0 = e.touches[0].clientY;
    };
    const handleTouchEnd = (e: TouchEvent) => {
      if (!e.changedTouches[0]) return;
      const dy = touchY0 - e.changedTouches[0].clientY;
      if (Math.abs(dy) > 48) stepReel(dy > 0 ? 1 : -1);
    };

    playerEl.addEventListener('touchstart', handleTouchStart, { passive: true });
    playerEl.addEventListener('touchend', handleTouchEnd, { passive: true });
    return () => {
      playerEl.removeEventListener('touchstart', handleTouchStart);
      playerEl.removeEventListener('touchend', handleTouchEnd);
    };
  }, [stepReel]);

  // Playback Timer Tick
  useEffect(() => {
    let rafId: number;
    let prev = performance.now();

    const loop = (ts: number) => {
      const dt = Math.min((ts - prev) / 1000, 0.05);
      prev = ts;

      if (isPlaying && !isScrubbingRef.current && activeReel) {
        setCurrentTime((cur) => {
          const next = cur + dt;
          return next >= activeReel.duration ? 0 : next;
        });
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, activeReel]);

  // Procedural Canvas Animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !activeReel) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let vTime = 0;
    let prev = performance.now();

    const nodes = Array.from({ length: 26 }, () => ({
      x: 0.1 + Math.random() * 0.8,
      y: 0.15 + Math.random() * 0.7,
      vx: (Math.random() - 0.5) * 0.035,
      vy: (Math.random() - 0.5) * 0.035,
      r: 1.4 + Math.random() * 1.8,
    }));

    const render = (ts: number) => {
      const dt = Math.min((ts - prev) / 1000, 0.05);
      prev = ts;
      if (isPlaying) vTime += dt;

      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(240, Math.floor(rect.width * dpr));
      const h = Math.max(420, Math.floor(rect.height * dpr));

      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      ctx.fillStyle = '#0B0B0E';
      ctx.fillRect(0, 0, w, h);

      // Accent radial glow
      const lx = w * (0.5 + Math.sin(vTime * 0.4) * 0.18);
      const ly = h * (0.42 + Math.cos(vTime * 0.32) * 0.08);
      const grad = ctx.createRadialGradient(lx, ly, w * 0.02, lx, ly, w * 0.85);
      grad.addColorStop(0, activeReel.accent + '42');
      grad.addColorStop(0.55, activeReel.accent + '12');
      grad.addColorStop(1, 'rgba(11,11,14,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Procedural scene
      if (activeReel.scene === 'neural') {
        ctx.lineWidth = 1;
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          if (isPlaying) {
            n.x += n.vx * dt;
            n.y += n.vy * dt;
            if (n.x < 0.08 || n.x > 0.92) n.vx *= -1;
            if (n.y < 0.16 || n.y > 0.80) n.vy *= -1;
          }
          const nx = n.x * w;
          const ny = n.y * h;
          for (let j = i + 1; j < nodes.length; j++) {
            const m = nodes[j];
            const d = Math.hypot((n.x - m.x) * w, (n.y - m.y) * h);
            if (d < w * 0.30) {
              const alpha = Math.floor((1 - d / (w * 0.30)) * 65).toString(16).padStart(2, '0');
              ctx.strokeStyle = activeReel.accent + alpha;
              ctx.beginPath();
              ctx.moveTo(nx, ny);
              ctx.lineTo(m.x * w, m.y * h);
              ctx.stroke();
            }
          }
          ctx.fillStyle = '#F4EFE6CC';
          ctx.beginPath();
          ctx.arc(nx, ny, n.r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (activeReel.scene === 'waveform') {
        for (let l = 0; l < 4; l++) {
          ctx.beginPath();
          ctx.lineWidth = l === 0 ? 2.2 : 1.1;
          ctx.strokeStyle = l === 0 ? activeReel.accent + 'CC' : 'rgba(244,239,230,0.16)';
          for (let x = 0; x <= w; x += 6) {
            const norm = x / w;
            const env = Math.sin(norm * Math.PI);
            const y =
              h * 0.47 +
              Math.sin(norm * 8 + vTime * (2.1 + l * 0.35) + l) * (h * 0.075) * env +
              Math.cos(norm * 16 - vTime * 1.4) * (h * 0.02) * env;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      } else if (activeReel.scene === 'terminal') {
        const rows = 14;
        const startY = h * 0.24;
        const gap = (h * 0.46) / rows;
        for (let r = 0; r < rows; r++) {
          const y = startY + r * gap;
          const pulse = 0.5 + 0.5 * Math.sin(vTime * 1.9 + r * 0.6);
          const barW = w * (0.24 + ((r * 37) % 44) / 100) * (0.86 + pulse * 0.14);
          const indent = w * (0.12 + (r % 3) * 0.05);
          ctx.fillStyle = r % 4 === 0 ? activeReel.accent + '68' : 'rgba(244,239,230,0.09)';
          ctx.beginPath();
          ctx.roundRect(indent, y, barW, 6, 3);
          ctx.fill();
        }
      } else if (activeReel.scene === 'grid') {
        const cols = 6;
        const rows = 9;
        const cell = Math.min(w * 0.11, h * 0.058);
        const ox = (w - cols * cell * 1.25) / 2;
        const oy = (h - rows * cell * 1.25) / 2;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const active = Math.sin(vTime * 2.1 - (r * 0.45 + c * 0.5)) > 0.62;
            const x = ox + c * cell * 1.25;
            const y = oy + r * cell * 1.25;
            ctx.fillStyle = active ? activeReel.accent + '55' : 'rgba(255,255,255,0.025)';
            ctx.strokeStyle = active ? activeReel.accent + 'AA' : 'rgba(255,255,255,0.07)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(x, y, cell, cell, 5);
            ctx.fill();
            ctx.stroke();
          }
        }
      } else {
        for (let k = 1; k <= 5; k++) {
          ctx.strokeStyle = k === 2 ? activeReel.accent + '66' : 'rgba(244,239,230,0.07)';
          ctx.lineWidth = k === 2 ? 1.8 : 1;
          const rad = w * (0.105 * k) + Math.sin(vTime * 1.1 + k) * 5;
          ctx.beginPath();
          ctx.arc(w / 2, h * 0.45, rad, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, activeReel]);

  // Scrubbing Handler
  const handleScrub = useCallback((clientX: number) => {
    if (!scrubberTrackRef.current || !activeReel) return;
    const rect = scrubberTrackRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const targetSec = ratio * activeReel.duration;
    setCurrentTime(targetSec);
    if (iframeRef.current) {
      sendYTCommand(iframeRef.current, 'seekTo', targetSec);
    }
  }, [activeReel]);

  const onMouseDownScrub = (e: React.MouseEvent) => {
    isScrubbingRef.current = true;
    handleScrub(e.clientX);
    const onMove = (ev: MouseEvent) => {
      if (isScrubbingRef.current) handleScrub(ev.clientX);
    };
    const onUp = () => {
      isScrubbingRef.current = false;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const onTouchStartScrub = (e: React.TouchEvent) => {
    if (!e.touches[0]) return;
    isScrubbingRef.current = true;
    handleScrub(e.touches[0].clientX);
    const onMove = (ev: TouchEvent) => {
      if (isScrubbingRef.current && ev.touches[0]) handleScrub(ev.touches[0].clientX);
    };
    const onEnd = () => {
      isScrubbingRef.current = false;
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
    };
    window.addEventListener('touchmove', onMove);
    window.addEventListener('touchend', onEnd);
  };

  const progressRatio = activeReel ? Math.min(1, Math.max(0, currentTime / activeReel.duration)) : 0;
  const currentIndex = activeReel ? filteredReels.findIndex((r) => r.id === activeReel.id) : 0;

  return (
    <div className="w-full h-screen flex flex-col bg-transparent text-[#F4EFE6] font-sans overflow-hidden select-none relative z-30">
      {/* Ambient Botanical Impressionist Background with Soft Vignette for Refraction Realism */}
      <div
        className="fixed inset-0 z-0 pointer-events-none bg-cover bg-center bg-no-repeat opacity-80 transition-opacity duration-700"
        style={{ backgroundImage: "url('/images/main_bg.webp')" }}
      />
      <div
        className="fixed inset-0 z-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 50% 30%, rgba(9, 9, 11, 0.45) 0%, rgba(9, 9, 11, 0.76) 60%, rgba(9, 9, 11, 0.94) 100%)",
        }}
      />

      <style>{`
        .thin-scroll::-webkit-scrollbar { width: 4px; height: 4px; }
        .thin-scroll::-webkit-scrollbar-track { background: transparent; }
        .thin-scroll::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.16); border-radius: 9999px; }
        .thin-scroll::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.32); }

        /* Apple Liquid Glass iOS 26/27 Platter */
        .apple-glass-platter {
          background: rgba(14, 14, 18, 0.72);
          backdrop-filter: blur(32px) saturate(200%);
          -webkit-backdrop-filter: blur(32px) saturate(200%);
          border: 1px solid rgba(255, 255, 255, 0.13);
          box-shadow:
            inset 0 1px 1px 0 rgba(255, 255, 255, 0.22),
            inset 0 -1px 1px 0 rgba(0, 0, 0, 0.45),
            0 24px 48px -12px rgba(0, 0, 0, 0.75);
        }

        /* Apple Liquid Glass Inset Cards */
        .apple-glass-card {
          background: rgba(22, 22, 28, 0.62);
          backdrop-filter: blur(16px) saturate(160%);
          -webkit-backdrop-filter: blur(16px) saturate(160%);
          border: 1px solid rgba(255, 255, 255, 0.08);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 8px 24px -6px rgba(0, 0, 0, 0.5);
        }

        /* Apple Liquid Glass Input/Search Wells */
        .apple-glass-inset {
          background: rgba(10, 10, 14, 0.58);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          border: 1px solid rgba(255, 255, 255, 0.09);
          box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.35);
        }

        /* Apple Floating Action Capsule */
        .apple-action-capsule {
          background: rgba(14, 14, 18, 0.78);
          backdrop-filter: blur(28px) saturate(200%);
          -webkit-backdrop-filter: blur(28px) saturate(200%);
          border: 1px solid rgba(255, 255, 255, 0.15);
          box-shadow:
            inset 0 1px 1px 0 rgba(255, 255, 255, 0.28),
            0 20px 40px -10px rgba(0, 0, 0, 0.7);
          border-radius: 9999px;
        }

        /* Apple Theater Video Player Bezel */
        .apple-theater-bezel {
          border-radius: 36px;
          border: 1px solid rgba(255, 255, 255, 0.16);
          box-shadow: 
            inset 0 1px 2px 0 rgba(255, 255, 255, 0.3),
            inset 0 -1px 2px 0 rgba(0, 0, 0, 0.6),
            0 32px 80px -16px rgba(0, 0, 0, 0.9),
            0 0 0 1px rgba(0, 0, 0, 0.7);
        }

        .reel-frame {
          height: min(calc(100vh - 68px), 760px);
          aspect-ratio: 9 / 16;
          max-width: calc(100vw - 84px);
        }
        @media (max-width: 640px) {
          .reel-frame {
            height: min(calc(100vh - 58px), 640px);
            max-width: calc(100vw - 64px);
            border-radius: 28px !important;
          }
        }

        @keyframes reelEnterUp {
          0% { opacity: 0.35; transform: translateY(22px) scale(0.985); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes reelEnterDown {
          0% { opacity: 0.35; transform: translateY(-22px) scale(0.985); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        .anim-reel-up { animation: reelEnterUp 0.26s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .anim-reel-down { animation: reelEnterDown 0.26s cubic-bezier(0.22, 1, 0.36, 1) forwards; }

        @keyframes discPulse {
          0% { opacity: 0.95; transform: scale(0.88); }
          45% { opacity: 0.95; transform: scale(1.04); }
          100% { opacity: 0; transform: scale(1.16); }
        }
        .anim-disc-pulse { animation: discPulse 0.48s cubic-bezier(0.22, 1, 0.36, 1) forwards; }

        .panel-rail {
          transition: width 0.3s cubic-bezier(0.16, 1, 0.3, 1),
                      min-width 0.3s cubic-bezier(0.16, 1, 0.3, 1),
                      margin 0.3s cubic-bezier(0.16, 1, 0.3, 1),
                      opacity 0.22s ease,
                      transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .rail-hidden-left {
          width: 0px !important;
          min-width: 0px !important;
          margin-left: 0px !important;
          margin-right: 0px !important;
          padding: 0px !important;
          border-width: 0px !important;
          opacity: 0;
          overflow: hidden;
          pointer-events: none;
          transform: translateX(-30px) scale(0.96);
        }
        .rail-hidden-right {
          width: 0px !important;
          min-width: 0px !important;
          margin-left: 0px !important;
          margin-right: 0px !important;
          padding: 0px !important;
          border-width: 0px !important;
          opacity: 0;
          overflow: hidden;
          pointer-events: none;
          transform: translateX(30px) scale(0.96);
        }

        .tip-wrap { position: relative; }
        .tip-label {
          position: absolute;
          right: calc(100% + 10px);
          top: 50%;
          transform: translateY(-50%) translateX(4px);
          padding: 4px 8px;
          border-radius: 8px;
          background: rgba(14, 14, 18, 0.88);
          backdrop-filter: blur(16px);
          border: 1px solid rgba(255, 255, 255, 0.14);
          font-family: monospace;
          font-size: 10px;
          color: #F4EFE6;
          white-space: nowrap;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.15s ease, transform 0.15s ease;
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.5);
        }
        .tip-wrap:hover .tip-label {
          opacity: 1;
          transform: translateY(-50%) translateX(0);
        }
      `}</style>

      {/* =======================================================================
          MAIN 3-COLUMN FULL-VIEWPORT WORKSPACE (NOTCH NAVBAR FLOATS ABOVE)
          ======================================================================= */}
      <div className="flex-1 min-h-0 w-full flex relative z-10 overflow-hidden">
        {/* Mobile Backdrop */}
        {((!leftOpen && false) || (leftOpen && typeof window !== 'undefined' && window.innerWidth < 1024)) && (
          <div
            onClick={() => setLeftOpen(false)}
            className="fixed inset-0 top-0 bg-black/65 backdrop-blur-sm z-20 xl:hidden"
          />
        )}

        {/* Floating Left Sidebar Toggle Button when Closed */}
        {!leftOpen && (
          <button
            type="button"
            onClick={() => setLeftOpen(true)}
            title="Open Channels ([)"
            className="fixed left-3.5 top-3.5 z-40 px-3.5 py-1.5 rounded-full apple-glass-platter text-[#8E8E93] hover:text-[#F4EFE6] hover:scale-105 active:scale-95 flex items-center gap-2 shadow-lg transition cursor-pointer text-xs font-mono"
          >
            <img
              src="/favicon.svg"
              alt="The Daily Circuit"
              className="w-4 h-4 rounded-[4px] object-cover ring-1 ring-white/10"
            />
            <span>CHANNELS</span>
          </button>
        )}

        {/* Floating Right Queue Toggle Button when Closed */}
        {!rightOpen && (
          <button
            type="button"
            onClick={() => setRightOpen(true)}
            title="Open Context & Queue (])"
            className="fixed right-3.5 top-3.5 z-40 px-3.5 py-1.5 rounded-full apple-glass-platter text-[#8E8E93] hover:text-[#F4EFE6] hover:scale-105 active:scale-95 flex items-center gap-1.5 shadow-lg transition cursor-pointer text-xs font-mono"
          >
            <span>QUEUE</span>
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <line x1="15" y1="4" x2="15" y2="20" />
            </svg>
          </button>
        )}

        {/* =====================================================================
            2. LEFT FLOATING CHANNELS PLATTER (268px, APPLE LIQUID GLASS)
            ===================================================================== */}
        <aside
          className={`panel-rail my-3 ml-3 h-[calc(100vh-24px)] w-[268px] min-w-[268px] apple-glass-platter rounded-[26px] flex flex-col z-30 max-lg:fixed max-lg:left-0 max-lg:top-3 max-lg:bottom-3 max-lg:my-0 max-lg:h-[calc(100vh-24px)] ${
            leftOpen ? '' : 'rail-hidden-left'
          }`}
        >
          {/* Channels Header with Real Daily Circuit Brand Logo */}
          <div className="p-3.5 pb-2.5 flex items-center justify-between border-b border-white/[0.08] shrink-0">
            <div className="flex items-center gap-2.5">
              <img
                src="/favicon.svg"
                alt="The Daily Circuit"
                className="w-5 h-5 rounded-[6px] object-cover ring-1 ring-white/20 shadow-sm"
              />
              <span className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[#F4EFE6]">
                CHANNELS
              </span>
            </div>
            <button
              type="button"
              onClick={() => setLeftOpen(false)}
              title="Collapse Channels ([)"
              className="w-7 h-7 rounded-full flex items-center justify-center text-[#8E8E93] hover:text-[#F4EFE6] bg-white/[0.04] hover:bg-white/[0.12] transition cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          {/* Quick Search Input inside Channels Sidebar */}
          <div className="px-3 pt-2.5 pb-2.5 border-b border-white/[0.08] shrink-0">
            <div className="relative flex items-center">
              <svg className="w-3.5 h-3.5 text-[#8E8E93] absolute left-3 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search reels or channels... (/)"
                className="w-full h-8 pl-9 pr-7 rounded-xl apple-glass-inset text-[11.5px] text-[#F4EFE6] placeholder:text-[#8E8E93]/70 focus:outline-none focus:border-white/25 transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 text-[11px] text-[#8E8E93] hover:text-[#F4EFE6] cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Top Pinned Filters */}
          <div className="p-3 space-y-1.5 border-b border-white/[0.08] shrink-0">
            {/* All Tech & AI Pill */}
            <button
              type="button"
              onClick={() => {
                setActiveChannel('all');
                setSearchQuery('');
              }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-[12.5px] font-medium transition cursor-pointer ${
                activeChannel === 'all'
                  ? 'bg-gradient-to-r from-[#E42B1A] to-[#F13A28] text-white shadow-[0_4px_16px_rgba(228,43,26,0.45)] border border-white/20'
                  : 'text-[#F4EFE6]/85 hover:text-[#F4EFE6] hover:bg-white/[0.06]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="7" width="20" height="14" rx="2.5" />
                  <polyline points="17 2 12 7 7 2" />
                </svg>
                <span>All Tech &amp; AI</span>
              </span>
              <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-full bg-black/30 text-white font-semibold">
                {ALL_TECH_REELS.length}
              </span>
            </button>

            {/* Saved Reels */}
            <button
              type="button"
              onClick={() => setActiveChannel('saved')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-[12.5px] font-medium transition cursor-pointer ${
                activeChannel === 'saved'
                  ? 'bg-white/[0.10] border border-white/15 text-[#F4EFE6]'
                  : 'text-[#8E8E93] hover:text-[#F4EFE6] hover:bg-white/[0.06]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill={activeChannel === 'saved' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                </svg>
                <span>Saved Reels</span>
              </span>
              <span className="font-mono text-[11px] text-[#8E8E93]">
                {savedIds.size}
              </span>
            </button>
          </div>

          {/* CHANNELS Header */}
          <div className="px-4 pt-3 pb-1.5 flex items-center justify-between shrink-0">
            <span className="font-mono text-[10px] font-semibold tracking-[0.16em] uppercase text-[#8E8E93]">
              CHANNELS
            </span>
            <span className="font-mono text-[10px] text-[#8E8E93]/70">
              {CURATED_TECH_CHANNELS.length}
            </span>
          </div>

          {/* Curated 11 Tech Channels List */}
          <div className="flex-1 overflow-y-auto thin-scroll px-2 pb-3 space-y-0.5">
            {CURATED_TECH_CHANNELS.map((ch) => {
              const active = activeChannel === ch.id;
              const count = ALL_TECH_REELS.filter((r) => r.channelId === ch.id).length;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setActiveChannel(ch.id)}
                  className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-left transition cursor-pointer ${
                    active
                      ? 'bg-white/[0.10] text-[#F4EFE6] border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]'
                      : 'text-[#F4EFE6]/80 hover:bg-white/[0.06] border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-7 h-7 rounded-[8px] flex items-center justify-center font-mono text-[10px] font-semibold text-white shrink-0 overflow-hidden ring-1 ring-white/15 shadow-sm"
                      style={{
                        backgroundColor: ch.accent + '22',
                        border: `1px solid ${ch.accent}66`,
                        color: ch.accent,
                      }}
                    >
                      <img
                        src={ch.avatar}
                        alt={ch.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                      <span className="hidden">{ch.abbr}</span>
                    </div>
                    <div className="min-w-0">
                      <div className={`text-[12.5px] font-medium truncate leading-tight ${active ? 'text-[#F4EFE6]' : 'text-[#F4EFE6]/90'}`}>
                        {ch.name}
                      </div>
                      <div className="font-mono text-[9.5px] tracking-wider uppercase text-[#8E8E93] truncate mt-0.5">
                        {ch.category}
                      </div>
                    </div>
                  </div>
                  <span className={`font-mono text-[10.5px] shrink-0 ${active ? 'text-[#E42B1A] font-semibold' : 'text-[#8E8E93]/80'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Minimal Edition Footer */}
          <div className="px-4 py-2.5 border-t border-white/[0.08] flex items-center justify-between font-mono text-[10px] text-[#8E8E93]/75 shrink-0">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              06:00 IST CURATED
            </span>
            <span>v1.0</span>
          </div>
        </aside>

        {/* =====================================================================
            3. CENTER 9:16 REEL THEATER (FLEX-1, APPLE LIQUID GLASS THEATER)
            ===================================================================== */}
        <main className="flex-1 min-w-0 h-full relative flex items-center justify-center overflow-hidden pt-12 sm:pt-14 pb-3">
          {/* Subtle topic-colored glow behind player */}
          {activeReel && (
            <div
              className="pointer-events-none absolute w-[380px] h-[520px] rounded-full blur-[120px] opacity-[0.20] transition-colors duration-700"
              style={{ background: activeReel.accent }}
            />
          )}

          {/* Empty Search / Saved State */}
          {!activeReel ? (
            <div className="relative z-10 apple-glass-platter rounded-[26px] p-7 max-w-sm text-center">
              <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/[0.12] flex items-center justify-center mx-auto mb-3 text-[#8E8E93]">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </div>
              <h3 className="font-serif text-xl text-[#F4EFE6] mb-1.5">No reels found</h3>
              <p className="text-[12.5px] text-[#8E8E93] mb-5 leading-relaxed">
                {activeChannel === 'saved'
                  ? 'Click the bookmark button or press S on any reel to save it here.'
                  : 'Clear your search or switch back to All Tech & AI.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveChannel('all');
                  setSearchQuery('');
                }}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#E42B1A] to-[#F13A28] hover:opacity-90 text-[12.5px] font-medium text-white transition cursor-pointer shadow-lg active:scale-95"
              >
                Show All Tech &amp; AI
              </button>
            </div>
          ) : (
            /* Active Reel Theater Stage */
            <div className="relative z-10 flex items-center gap-3.5">
              {/* 9:16 Vertical Reel Player with Apple Theater Bezel */}
              <div
                ref={playerRef}
                className={`reel-frame relative overflow-hidden bg-black apple-theater-bezel flex flex-col justify-between ${
                  reelAnimDir === 'down' ? 'anim-reel-up' : reelAnimDir === 'up' ? 'anim-reel-down' : ''
                }`}
              >
                {/* Layer 1: Procedural Canvas Backdrop */}
                <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />

                {/* Layer 2: Embedded YouTube IFrame when videoId is available */}
                {activeReel.videoId && (
                  <iframe
                    ref={iframeRef}
                    key={activeReel.id}
                    src={`https://www.youtube.com/embed/${activeReel.videoId}?enablejsapi=1&autoplay=1&mute=${
                      isMuted ? 1 : 0
                    }&loop=1&playlist=${activeReel.videoId}&playsinline=1&controls=0&modestbranding=1&rel=0`}
                    title={activeReel.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    className="absolute inset-0 w-full h-full border-0 pointer-events-auto opacity-90"
                  />
                )}

                {/* Layer 3: Legibility Gradients */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/75 via-transparent to-black/85" />

                {/* Top Overlay: Channel Pill (Left) + Mute Button (Right) */}
                <div className="relative z-20 p-3.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-black/60 backdrop-blur-xl border border-white/15 min-w-0 max-w-[70%] shadow-md">
                    <div
                      className="w-5 h-5 rounded-full overflow-hidden shrink-0 border border-white/20 bg-[#16161A] flex items-center justify-center shadow-sm"
                      style={{ backgroundColor: activeReel.accent }}
                    >
                      {activeChannelMeta?.avatar ? (
                        <img
                          src={activeChannelMeta.avatar}
                          alt={activeReel.channelName}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                      ) : null}
                      <span className="font-mono text-[9px] font-bold text-white">
                        {activeReel.abbr}
                      </span>
                    </div>
                    <span className="text-[11.5px] font-medium text-[#F4EFE6] truncate">
                      {activeReel.channelName}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleMute();
                      }}
                      title="Mute / Unmute (M)"
                      aria-label="Mute or unmute"
                      className="w-7 h-7 rounded-full bg-black/60 backdrop-blur-xl border border-white/15 flex items-center justify-center text-[#F4EFE6]/90 hover:bg-white/15 hover:text-white transition cursor-pointer active:scale-90"
                    >
                      {isMuted ? (
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                          <line x1="23" y1="9" x2="17" y2="15" />
                          <line x1="17" y1="9" x2="23" y2="15" />
                        </svg>
                      ) : (
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                          <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                {/* Center Click Surface: Play/Pause Disc */}
                <div
                  onClick={togglePlay}
                  className="relative z-20 flex-1 flex flex-col items-center justify-center px-5 cursor-pointer"
                >
                  {/* Center Flash Disc */}
                  <div
                    className={`w-14 h-14 rounded-full bg-black/60 border border-white/20 backdrop-blur-xl flex items-center justify-center text-[#F4EFE6] pointer-events-none transition-opacity shadow-lg ${
                      discFlash ? 'anim-disc-pulse' : 'opacity-0'
                    }`}
                  >
                    {isPlaying ? (
                      <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                        <polygon points="7 4 20 12 7 20 7 4" />
                      </svg>
                    ) : (
                      <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                        <rect x="6" y="4" width="4" height="16" rx="1" />
                        <rect x="14" y="4" width="4" height="16" rx="1" />
                      </svg>
                    )}
                  </div>
                </div>

                {/* Bottom Overlay: Time, Scrubber & Official YouTube Link */}
                <div className="relative z-20 px-4 pb-3.5 pt-4 space-y-2 bg-gradient-to-t from-black/95 via-black/70 to-transparent">
                  <div className="flex items-center justify-between font-mono text-[11px] text-[#F4EFE6]/85 tabular-nums">
                    <span>{fmtTime(currentTime)} / {fmtTime(activeReel.duration)}</span>
                    <span className="text-[10px] text-[#8E8E93]">
                      {currentIndex + 1} / {filteredReels.length}
                    </span>
                  </div>

                  {/* Interactive Scrub Bar */}
                  <div
                    ref={scrubberTrackRef}
                    role="slider"
                    aria-label="Reel progress scrubber"
                    tabIndex={0}
                    onMouseDown={onMouseDownScrub}
                    onTouchStart={onTouchStartScrub}
                    className="w-full h-3 flex items-center cursor-pointer group/scrub touch-none"
                  >
                    <div className="w-full h-[3.5px] group-hover/scrub:h-[6px] bg-white/20 rounded-full relative transition-all">
                      <div
                        className="h-full bg-gradient-to-r from-[#F13A28] to-[#E42B1A] rounded-full relative shadow-[0_0_8px_rgba(228,43,26,0.6)]"
                        style={{ width: `${(progressRatio * 100).toFixed(2)}%` }}
                      >
                        <span className="w-3 h-3 rounded-full bg-[#F4EFE6] ring-2 ring-[#E42B1A] shadow-md absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 opacity-0 group-hover/scrub:opacity-100 transition-opacity" />
                      </div>
                    </div>
                  </div>

                  {/* Bottom Attribution Row */}
                  <div className="flex items-center justify-between pt-0.5">
                    <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#8E8E93]">
                      • {activeReel.category}
                    </span>
                    <a
                      href={activeReel.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-[#F4EFE6]/85 hover:text-white hover:bg-white/10 transition"
                    >
                      <svg className="w-3.5 h-3.5 text-[#FF0000]" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
                      </svg>
                      <span className="text-[10.5px] font-semibold tracking-tight">YouTube</span>
                    </a>
                  </div>
                </div>
              </div>

              {/* Apple Liquid Glass Floating Action Capsule Beside the Player */}
              <div className="apple-action-capsule p-1.5 flex flex-col items-center gap-2 z-20">
                {/* Prev (↑) */}
                <div className="tip-wrap">
                  <button
                    type="button"
                    onClick={() => stepReel(-1)}
                    aria-label="Previous Reel"
                    className="w-10 h-10 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/[0.12] flex items-center justify-center text-[#F4EFE6]/90 hover:text-white transition cursor-pointer active:scale-90"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="18 15 12 9 6 15" />
                    </svg>
                  </button>
                  <span className="tip-label">Prev · ↑</span>
                </div>

                {/* Next (↓) in Apple Vermilion */}
                <div className="tip-wrap">
                  <button
                    type="button"
                    onClick={() => stepReel(1)}
                    aria-label="Next Reel"
                    className="w-10 h-10 rounded-full bg-gradient-to-b from-[#F13A28] to-[#E42B1A] border border-white/25 flex items-center justify-center text-white transition cursor-pointer active:scale-90 shadow-[0_4px_16px_rgba(228,43,26,0.45)]"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </button>
                  <span className="tip-label">Next · ↓</span>
                </div>

                <div className="w-5 h-px bg-white/[0.12] my-0.5" />

                {/* Mute (M) */}
                <div className="tip-wrap">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label="Mute or unmute"
                    className="w-10 h-10 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/[0.12] flex items-center justify-center text-[#F4EFE6]/90 hover:text-white transition cursor-pointer active:scale-90"
                  >
                    {isMuted ? (
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                        <line x1="23" y1="9" x2="17" y2="15" />
                        <line x1="17" y1="9" x2="23" y2="15" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                      </svg>
                    )}
                  </button>
                  <span className="tip-label">Mute · M</span>
                </div>

                {/* Save / Bookmark (S) */}
                <div className="tip-wrap">
                  <button
                    type="button"
                    onClick={toggleSave}
                    aria-label="Save Reel"
                    className={`w-10 h-10 rounded-full border border-white/[0.12] flex items-center justify-center transition cursor-pointer active:scale-90 ${
                      savedIds.has(activeReel.id)
                        ? 'bg-[#E42B1A]/20 text-[#E42B1A] border-[#E42B1A]/40'
                        : 'bg-white/[0.06] hover:bg-white/[0.14] text-[#F4EFE6]/90 hover:text-white'
                    }`}
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill={savedIds.has(activeReel.id) ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                    </svg>
                  </button>
                  <span className="tip-label">Save · S</span>
                </div>

                {/* Share */}
                <div className="tip-wrap">
                  <button
                    type="button"
                    onClick={shareCurrent}
                    aria-label="Share Reel"
                    className="w-10 h-10 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/[0.12] flex items-center justify-center text-[#F4EFE6]/90 hover:text-white transition cursor-pointer active:scale-90"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="18" cy="5" r="3" />
                      <circle cx="6" cy="12" r="3" />
                      <circle cx="18" cy="19" r="3" />
                      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                    </svg>
                  </button>
                  <span className="tip-label">Share</span>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* =====================================================================
            4. RIGHT EDITORIAL CONTEXT & QUEUE PLATTER (330px, APPLE LIQUID GLASS)
            ===================================================================== */}
        <aside
          className={`panel-rail my-3 mr-3 h-[calc(100vh-24px)] w-[330px] min-w-[330px] apple-glass-platter rounded-[26px] flex flex-col z-30 max-xl:fixed max-xl:right-0 max-xl:top-3 max-xl:bottom-3 max-xl:my-0 max-xl:h-[calc(100vh-24px)] ${
            rightOpen ? '' : 'rail-hidden-right'
          }`}
        >
          {/* Header with Shortcuts & Collapse Toggle */}
          <div className="p-3.5 pb-2.5 flex items-center justify-between border-b border-white/[0.08] shrink-0">
            <span className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#8E8E93] uppercase">
              Editorial Context
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowShortcuts(true)}
                title="Keyboard Shortcuts (?)"
                className="w-6 h-6 rounded-full border border-white/[0.12] font-mono text-[11px] text-[#8E8E93] hover:text-[#F4EFE6] bg-white/[0.04] hover:bg-white/[0.12] flex items-center justify-center transition cursor-pointer"
              >
                ?
              </button>
              <button
                type="button"
                onClick={() => setRightOpen(false)}
                title="Collapse Panel (])"
                className="w-6 h-6 rounded-full flex items-center justify-center text-[#8E8E93] hover:text-[#F4EFE6] bg-white/[0.04] hover:bg-white/[0.12] transition cursor-pointer"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          </div>
          {activeReel && (
            <div className="p-4 border-b border-white/[0.08] shrink-0">
              {/* Category Badge */}
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium tracking-[0.14em] uppercase">
                  <span
                    className="w-1.5 h-1.5 rounded-full animate-pulse"
                    style={{ backgroundColor: activeReel.accent }}
                  />
                  <span className="text-[#F4EFE6]/90">{activeReel.category}</span>
                </span>
                <span className="font-mono text-[10px] text-[#8E8E93]">{activeReel.ago}</span>
              </div>

              {/* Editorial Serif Headline */}
              <h1 className="font-serif text-[19px] leading-[1.28] font-medium text-[#F4EFE6] tracking-[-0.01em] mb-3">
                {activeReel.title}
              </h1>

              {/* Creator Row with Real Profile Picture */}
              <div className="flex items-center gap-2.5 mb-3 p-2 rounded-xl apple-glass-card">
                <div
                  className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-white/20 bg-[#16161A] flex items-center justify-center shadow-md"
                  style={{ backgroundColor: activeReel.accent }}
                >
                  {activeChannelMeta?.avatar ? (
                    <img
                      src={activeChannelMeta.avatar}
                      alt={activeReel.channelName}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  ) : null}
                  <span className="font-mono text-[10px] font-bold text-white">
                    {activeReel.abbr}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-[12.5px] font-medium text-[#F4EFE6] truncate">
                    {activeReel.channelName}
                  </p>
                  <p className="font-mono text-[10px] text-[#8E8E93]">
                    {fmtTime(activeReel.duration)} · TECH SHORT
                  </p>
                </div>
              </div>

              {/* Brief Signal Summary */}
              <p className="text-[12px] leading-relaxed text-[#8E8E93] mb-3.5">
                {activeReel.summary}
              </p>

              {/* Watch on YouTube Button */}
              <a
                href={activeReel.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/[0.12] text-[12px] font-medium text-[#F4EFE6] flex items-center justify-center gap-1.5 transition active:scale-98 shadow-sm"
              >
                <span>Watch on YouTube</span>
                <span className="text-[#E42B1A] text-[13px] leading-none">↗</span>
              </a>

              {/* Attribution Note */}
              <p className="mt-2 font-mono text-[9.5px] leading-relaxed text-[#8E8E93]/75">
                Official YouTube Embed — Views &amp; ad revenue go directly to creators.
              </p>
            </div>
          )}

          {/* UP NEXT Queue Header */}
          <div className="px-5 pt-3 pb-2 flex items-center justify-between shrink-0">
            <span className="font-mono text-[10px] font-semibold tracking-[0.16em] uppercase text-[#8E8E93]">
              Up Next
            </span>
            <span className="font-mono text-[10px] text-[#8E8E93]/70">
              {filteredReels.length} REELS
            </span>
          </div>

          {/* Scrollable Queue List with Clearance for Corner Inky Chatbot */}
          <div className="flex-1 overflow-y-auto thin-scroll px-3 pb-28 space-y-1.5">
            {filteredReels.map((r) => {
              const isCur = activeReel?.id === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    if (r.id !== activeReel?.id) {
                      setActiveReelId(r.id);
                      setCurrentTime(0);
                      setIsPlaying(true);
                      setReelAnimDir('down');
                      setTimeout(() => setReelAnimDir(null), 300);
                    }
                  }}
                  className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition cursor-pointer ${
                    isCur
                      ? 'bg-white/[0.12] border border-white/20 shadow-[0_4px_16px_rgba(0,0,0,0.35)]'
                      : 'apple-glass-card hover:bg-white/[0.08] border border-white/[0.06]'
                  }`}
                >
                  {/* Real YouTube Short Thumbnail */}
                  <div className="w-11 h-16 rounded-[9px] shrink-0 relative overflow-hidden border border-white/[0.14] bg-black/40 shadow-sm">
                    {r.videoId ? (
                      <img
                        src={`https://i.ytimg.com/vi/${r.videoId}/mqdefault.jpg`}
                        alt={r.title}
                        loading="lazy"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const img = e.target as HTMLImageElement;
                          const ch = CURATED_TECH_CHANNELS.find((c) => c.id === r.channelId);
                          if (ch?.avatar && img.src !== ch.avatar) {
                            img.src = ch.avatar;
                          }
                        }}
                      />
                    ) : (
                      <div
                        className="w-full h-full flex items-center justify-center font-mono text-[9.5px] font-semibold text-[#F4EFE6]/90"
                        style={{ background: `radial-gradient(circle at 50% 35%, ${r.accent}45 0%, #09090B 85%)` }}
                      >
                        {r.abbr}
                      </div>
                    )}
                    {isCur && (
                      <span className="absolute bottom-1 left-1.5 right-1.5 h-0.5 rounded-full bg-[#E42B1A] shadow-[0_0_8px_#E42B1A]" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`text-[12px] font-medium leading-snug line-clamp-2 ${isCur ? 'text-[#F4EFE6]' : 'text-[#F4EFE6]/80'}`}>
                      {r.title}
                    </p>
                    <div className="flex items-center justify-between gap-2 mt-1.5 font-mono text-[10px] text-[#8E8E93]">
                      <span className="truncate">{r.channelName}</span>
                      <span className="shrink-0">{fmtTime(r.duration)}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      {/* =======================================================================
          BROADSHEET PREVIEW MODAL
          ======================================================================= */}
      {showBroadsheetModal && (
        <div
          onClick={() => setShowBroadsheetModal(false)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#0F0F12] border border-white/[0.08] w-full max-w-md rounded-2xl p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#E42B1A]">
                06:00 IST EDITION
              </span>
              <button
                type="button"
                onClick={() => setShowBroadsheetModal(false)}
                className="w-7 h-7 rounded-lg hover:bg-[#16161A] text-[#8E8E93] hover:text-[#F4EFE6] cursor-pointer"
              >
                ✕
              </button>
            </div>
            <h2 className="font-serif text-2xl text-[#F4EFE6] mb-2">The Daily Circuit Broadsheet</h2>
            <p className="text-[13px] text-[#8E8E93] leading-relaxed mb-5">
              Your finite 8-page daily tech broadsheet covers model deltas, top repositories, and arXiv breakthroughs without algorithmic noise.
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowBroadsheetModal(false)}
                className="px-3.5 py-2 rounded-lg bg-[#16161A] hover:bg-white/10 text-[12px] text-[#8E8E93] hover:text-[#F4EFE6] transition cursor-pointer"
              >
                Stay in Tech Reels
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowBroadsheetModal(false);
                  if (onViewChange) onViewChange('miranda');
                  else if (onBackToHome) onBackToHome();
                }}
                className="px-4 py-2 rounded-lg bg-[#E42B1A] hover:bg-[#E42B1A]/90 text-[12.5px] font-medium text-white transition cursor-pointer"
              >
                Switch to Broadsheet →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          KEYBOARD SHORTCUTS MODAL
          ======================================================================= */}
      {showShortcuts && (
        <div
          onClick={() => setShowShortcuts(false)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#0F0F12] border border-white/[0.08] w-full max-w-sm rounded-2xl p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4 pb-2.5 border-b border-white/[0.08]">
              <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-[#F4EFE6]">
                Keyboard Shortcuts
              </span>
              <button
                type="button"
                onClick={() => setShowShortcuts(false)}
                className="w-7 h-7 rounded-lg hover:bg-[#16161A] text-[#8E8E93] hover:text-[#F4EFE6] cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="space-y-2.5 text-[12.5px]">
              <div className="flex items-center justify-between">
                <span className="text-[#8E8E93]">Previous / Next Reel</span>
                <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#09090B] border border-white/[0.08] text-[#F4EFE6]">
                  ↑ / ↓
                </kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8E8E93]">Play / Pause</span>
                <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#09090B] border border-white/[0.08] text-[#F4EFE6]">
                  Space
                </kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8E8E93]">Mute / Unmute</span>
                <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#09090B] border border-white/[0.08] text-[#F4EFE6]">
                  M
                </kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8E8E93]">Save / Bookmark</span>
                <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#09090B] border border-white/[0.08] text-[#F4EFE6]">
                  S
                </kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8E8E93]">Focus Search</span>
                <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#09090B] border border-white/[0.08] text-[#F4EFE6]">
                  /
                </kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8E8E93]">Toggle Left / Right Panels</span>
                <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#09090B] border border-white/[0.08] text-[#F4EFE6]">
                  [ / ]
                </kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8E8E93]">Show Shortcuts</span>
                <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#09090B] border border-white/[0.08] text-[#F4EFE6]">
                  ?
                </kbd>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-[#16161A] border border-white/[0.08] px-4 py-2 rounded-lg text-[12px] text-[#F4EFE6] flex items-center gap-2 shadow-xl animate-fade-in">
          <span className="w-1.5 h-1.5 rounded-full bg-[#E42B1A]" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  ChevronUp,
  ChevronDown,
  Volume2,
  VolumeX,
  ExternalLink,
  Tv,
} from 'lucide-react';
import {
  CURATED_TECH_CHANNELS,
  FALLBACK_TECH_REELS,
  type TechReelItem,
} from '../../data/techReels';

export function TechReelsStage() {
  const [reels, setReels] = useState<TechReelItem[]>(FALLBACK_TECH_REELS);
  const [selectedChannel, setSelectedChannel] = useState<string>('ALL');
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(true);

  const feedRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Silently fetch latest Shorts from /api/reels on mount (with curated fallback already ready)
  useEffect(() => {
    let cancelled = false;
    fetch('/api/reels')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && Array.isArray(data?.reels) && data.reels.length > 0) {
          setReels(data.reels);
        }
      })
      .catch(() => {
        // Keep fallback reels
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredReels = useMemo(() => {
    if (selectedChannel === 'ALL') return reels;
    return reels.filter((r) => r.channelId === selectedChannel);
  }, [reels, selectedChannel]);

  // Reset scroll to top when switching channels
  useEffect(() => {
    setActiveIndex(0);
    if (feedRef.current) {
      feedRef.current.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [selectedChannel]);

  // Instagram-style snap-scroll IntersectionObserver: detects whichever reel is in view
  useEffect(() => {
    const container = feedRef.current;
    if (!container) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = Number((entry.target as HTMLElement).dataset.index);
            if (!Number.isNaN(idx)) {
              setActiveIndex(idx);
            }
          }
        }
      },
      {
        root: container,
        threshold: 0.65,
      }
    );

    slideRefs.current.forEach((el) => {
      if (el) io.observe(el);
    });

    return () => io.disconnect();
  }, [filteredReels]);

  const scrollToIndex = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(filteredReels.length - 1, idx));
      const el = slideRefs.current[clamped];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [filteredReels.length]
  );

  // Keyboard shortcuts (ArrowUp / ArrowDown / M to mute)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        scrollToIndex(activeIndex + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        scrollToIndex(activeIndex - 1);
      } else if (e.key === 'm' || e.key === 'M') {
        setMuted((m) => !m);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, scrollToIndex]);

  const currentReel = filteredReels[activeIndex] ?? filteredReels[0];

  return (
    <section
      className="relative w-full h-screen pt-[68px] pb-4 px-3 sm:px-6 flex flex-col md:flex-row items-center justify-center gap-4 lg:gap-8 overflow-hidden select-none"
      aria-label="Curated Tech & AI Instagram-Style Reels"
    >
      {/* LEFT SIDEBAR: Curated Tech & AI Channel Selector */}
      <aside
        className="w-full md:w-[230px] shrink-0 z-20 flex md:flex-col gap-1.5 overflow-x-auto md:overflow-visible pb-1 md:pb-0 md:p-3.5 md:rounded-2xl md:bg-black/55 md:border md:border-white/12 md:backdrop-blur-md"
        aria-label="Tech Channels"
      >
        <div className="hidden md:flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.18em] text-[#F5F3EE]/50 px-2 pb-1.5 mb-1 border-b border-white/10">
          <Tv size={11} className="text-[#D63B24]" />
          <span>CHANNELS</span>
        </div>

        <button
          type="button"
          onClick={() => setSelectedChannel('ALL')}
          className={`shrink-0 text-left px-3 py-2 rounded-xl font-mono text-[11px] tracking-wide transition cursor-pointer flex items-center justify-between gap-2 ${
            selectedChannel === 'ALL'
              ? 'bg-[#D63B24] text-white font-bold shadow-[0_0_16px_rgba(214,59,36,0.35)]'
              : 'bg-black/50 md:bg-transparent text-[#F5F3EE]/75 hover:bg-white/10 hover:text-white border border-white/10 md:border-0'
          }`}
        >
          <span>All Tech &amp; AI</span>
          <span className="text-[9.5px] opacity-75 tabular-nums">{reels.length}</span>
        </button>

        {CURATED_TECH_CHANNELS.map((ch) => {
          const count = reels.filter((r) => r.channelId === ch.id).length;
          const isActive = selectedChannel === ch.id;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => setSelectedChannel(ch.id)}
              className={`shrink-0 text-left px-3 py-2 rounded-xl font-mono text-[11px] tracking-wide transition cursor-pointer flex items-center justify-between gap-2 ${
                isActive
                  ? 'bg-[#F5F3EE] text-[#121214] font-bold'
                  : 'bg-black/50 md:bg-transparent text-[#F5F3EE]/75 hover:bg-white/10 hover:text-white border border-white/10 md:border-0'
              }`}
            >
              <div className="truncate">
                <div className="truncate">{ch.name}</div>
                <div className={`hidden md:block text-[8.5px] uppercase tracking-wider ${isActive ? 'text-[#121214]/60' : 'text-[#F5F3EE]/40'}`}>
                  {ch.topic}
                </div>
              </div>
              <span className="text-[9.5px] opacity-70 tabular-nums shrink-0">{count}</span>
            </button>
          );
        })}
      </aside>

      {/* CENTER: Instagram-Style Continuous Vertical Snap-Scroll Feed */}
      <div className="flex items-center justify-center gap-3 sm:gap-5 z-20 min-h-0 flex-1 md:flex-initial">
        <div
          ref={feedRef}
          className="relative overflow-y-scroll snap-y snap-mandatory rounded-[28px] bg-black border border-white/20 shadow-[0_24px_70px_rgba(0,0,0,0.85)]"
          style={{
            height: 'min(80vh, 690px)',
            aspectRatio: '9 / 16',
            scrollbarWidth: 'none',
          }}
        >
          {filteredReels.map((reel, idx) => {
            const isActive = idx === activeIndex;
            const isNear = Math.abs(idx - activeIndex) <= 1;
            return (
              <div
                key={reel.videoId}
                ref={(el) => {
                  slideRefs.current[idx] = el;
                }}
                data-index={idx}
                className="relative w-full h-full snap-start snap-always shrink-0 overflow-hidden bg-[#0e0e11]"
              >
                {/* Crisp Thumbnail Layer (always visible while iframe loads) */}
                {isNear && (
                  <img
                    src={`https://i.ytimg.com/vi/${reel.videoId}/hqdefault.jpg`}
                    alt={reel.title}
                    className="absolute inset-0 w-full h-full object-cover opacity-80"
                    loading="lazy"
                  />
                )}

                {/* Official YouTube Embed (only mounted for active slide for 60fps scroll) */}
                {isActive && (
                  <iframe
                    key={`${reel.videoId}-${muted ? 'm' : 'u'}`}
                    src={`https://www.youtube.com/embed/${reel.videoId}?autoplay=1&mute=${
                      muted ? 1 : 0
                    }&loop=1&playlist=${reel.videoId}&playsinline=1&rel=0`}
                    title={reel.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    className="relative z-10 w-full h-full border-0"
                  />
                )}

                {/* Top Overlay Pill (Channel + Index) */}
                <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between pointer-events-none">
                  <span className="px-2.5 py-1 rounded-full bg-black/75 border border-white/15 font-mono text-[9.5px] font-semibold text-[#F5F3EE]">
                    {reel.channel}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-black/75 border border-white/15 font-mono text-[9px] text-[#F5F3EE]/80 tabular-nums">
                    {idx + 1} / {filteredReels.length}
                  </span>
                </div>

                {/* Bottom Overlay Info (Mobile / Compact) */}
                <div className="xl:hidden absolute bottom-12 left-3 right-3 z-20 p-2.5 rounded-xl bg-black/75 border border-white/12 pointer-events-auto">
                  <div className="font-serif text-[12.5px] font-bold text-[#F5F3EE] leading-snug line-clamp-2">
                    {reel.title}
                  </div>
                  <div className="mt-1 flex items-center justify-between font-mono text-[9px] text-[#F5F3EE]/70">
                    <span>{reel.topic}</span>
                    <a
                      href={reel.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-amber-300"
                    >
                      <span>Watch on YouTube</span>
                      <ExternalLink size={10} />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Controls Rail */}
        <div className="flex flex-col items-center gap-2.5">
          <button
            type="button"
            onClick={() => scrollToIndex(activeIndex - 1)}
            disabled={activeIndex <= 0}
            className="w-10 h-10 rounded-full bg-black/65 hover:bg-black/90 disabled:opacity-30 border border-white/15 text-[#F5F3EE] flex items-center justify-center transition cursor-pointer"
            title="Previous Reel (↑)"
            aria-label="Previous Reel"
          >
            <ChevronUp size={18} />
          </button>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="w-10 h-10 rounded-full bg-black/65 hover:bg-black/90 border border-white/15 text-[#F5F3EE] flex items-center justify-center transition cursor-pointer"
            title={muted ? 'Unmute (M)' : 'Mute (M)'}
            aria-label={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>

          <button
            type="button"
            onClick={() => scrollToIndex(activeIndex + 1)}
            disabled={activeIndex >= filteredReels.length - 1}
            className="w-10 h-10 rounded-full bg-[#D63B24] hover:bg-[#ef4444] disabled:opacity-30 border border-white/15 text-white flex items-center justify-center transition cursor-pointer shadow-[0_0_16px_rgba(214,59,36,0.4)]"
            title="Next Reel (↓)"
            aria-label="Next Reel"
          >
            <ChevronDown size={18} />
          </button>
        </div>
      </div>

      {/* RIGHT DESKTOP ATTRIBUTION CARD */}
      {currentReel && (
        <div className="hidden xl:flex flex-col justify-between w-[235px] shrink-0 p-4 rounded-2xl bg-black/55 border border-white/12 backdrop-blur-md text-[#F5F3EE] z-20">
          <div>
            <div className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-widest text-[#30D158] mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#30D158] animate-pulse" />
              <span>{currentReel.topic}</span>
            </div>
            <h2 className="font-serif text-[17px] font-bold leading-snug mb-2">
              {currentReel.title}
            </h2>
            <div className="font-mono text-[11px] text-[#F5F3EE]/70 flex items-center gap-1.5">
              <Tv size={12} className="text-[#D63B24]" />
              <span>{currentReel.channel}</span>
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-white/10 space-y-2">
            <a
              href={currentReel.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-mono text-[10px] text-amber-300 hover:text-amber-200 transition"
            >
              <span>Watch on YouTube</span>
              <ExternalLink size={11} />
            </a>
            <p className="font-mono text-[9px] leading-relaxed text-[#F5F3EE]/45">
              Official YouTube Embed · Views &amp; ad revenue go directly to creators.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

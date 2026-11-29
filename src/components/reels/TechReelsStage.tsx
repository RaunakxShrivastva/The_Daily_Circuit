import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  ChevronUp,
  ChevronDown,
  Volume2,
  VolumeX,
  ExternalLink,
  Tv,
  Menu,
} from 'lucide-react';
import {
  CURATED_TECH_CHANNELS,
  FALLBACK_TECH_REELS,
  type TechReelItem,
} from '../../data/techReels';

function sendYTCommand(iframe: HTMLIFrameElement | null | undefined, func: string) {
  if (!iframe?.contentWindow) return;
  try {
    iframe.contentWindow.postMessage(
      JSON.stringify({ event: 'command', func, args: '' }),
      '*'
    );
  } catch {
    // ignore cross-origin postMessage errors before iframe init
  }
}

function getChannelMonogram(name: string) {
  const clean = name.replace(/^(The\s+|Google\s+for\s+)/i, '');
  const words = clean.trim().split(/\s+/);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function getChannelGradient(name: string) {
  const n = name.toLowerCase();
  if (n.includes('openai')) return 'from-emerald-600 to-teal-800';
  if (n.includes('deepmind')) return 'from-blue-600 to-indigo-800';
  if (n.includes('nvidia')) return 'from-green-600 to-emerald-800';
  if (n.includes('verge')) return 'from-rose-600 to-pink-800';
  if (n.includes('wes')) return 'from-amber-600 to-yellow-800';
  if (n.includes('techlinked')) return 'from-purple-600 to-indigo-800';
  if (n.includes('berman')) return 'from-cyan-600 to-blue-800';
  if (n.includes('wolfe')) return 'from-red-600 to-orange-800';
  if (n.includes('chuck')) return 'from-orange-600 to-amber-800';
  if (n.includes('google')) return 'from-blue-500 to-red-500';
  if (n.includes('android')) return 'from-emerald-500 to-green-700';
  return 'from-neutral-700 to-neutral-900';
}

function ChannelAvatar({
  src,
  name,
  className = '',
}: {
  src?: string;
  name: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`rounded-full flex items-center justify-center font-mono font-bold text-[10px] text-white bg-gradient-to-br shadow-inner shrink-0 ${getChannelGradient(name)} ${className}`}
        title={name}
      >
        {getChannelMonogram(name)}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      onError={() => setFailed(true)}
      className={`rounded-full object-cover shrink-0 ${className}`}
      loading="lazy"
    />
  );
}

export function TechReelsStage() {
  const [reels, setReels] = useState<TechReelItem[]>(FALLBACK_TECH_REELS);
  const [selectedChannel, setSelectedChannel] = useState<string>('ALL');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(true);

  const feedRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const iframeRefs = useRef<(HTMLIFrameElement | null)[]>([]);

  // Silently fetch latest Shorts from /api/reels on mount
  useEffect(() => {
    let cancelled = false;
    fetch('/api/reels')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && Array.isArray(data?.reels) && data.reels.length > 0) {
          setReels(data.reels);
        }
      })
      .catch(() => {});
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

  // Instagram-style snap-scroll IntersectionObserver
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

  // Zero-reload play/pause + mute sync via YouTube IFrame Player API postMessage
  useEffect(() => {
    iframeRefs.current.forEach((iframe, idx) => {
      if (!iframe) return;
      if (idx === activeIndex) {
        sendYTCommand(iframe, muted ? 'mute' : 'unMute');
        sendYTCommand(iframe, 'playVideo');
      } else {
        sendYTCommand(iframe, 'pauseVideo');
      }
    });
  }, [activeIndex, muted]);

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
  const currentChannelMeta = CURATED_TECH_CHANNELS.find(
    (c) => c.id === currentReel?.channelId
  );

  return (
    <section
      className="relative w-full h-screen pt-[68px] pb-4 px-3 sm:px-6 flex flex-col md:flex-row items-center justify-center gap-4 lg:gap-7 overflow-hidden select-none"
      aria-label="Curated Tech & AI Instagram-Style Reels"
    >
      {/* LEFT SIDEBAR: YouTube-Style Collapsible Channel Rail with Profile Pictures */}
      <aside
        className={`w-full shrink-0 z-20 flex md:flex-col gap-1.5 overflow-x-auto md:max-h-[82vh] md:overflow-y-auto pb-1 md:pb-2.5 md:p-2.5 md:rounded-2xl md:bg-black/60 md:border md:border-white/12 md:backdrop-blur-md transition-[width] duration-250 ease-out ${
          sidebarOpen ? 'md:w-[244px]' : 'md:w-[68px]'
        }`}
        style={{ scrollbarWidth: 'none' }}
        aria-label="Tech Channels"
      >
        {/* Collapse / Expand Toggle Row (Desktop) */}
        <div
          className={`hidden md:flex items-center pb-2 mb-1 border-b border-white/10 ${
            sidebarOpen ? 'justify-between px-1.5' : 'justify-center'
          }`}
        >
          {sidebarOpen && (
            <span className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-[#F5F3EE]/55">
              CHANNELS
            </span>
          )}
          <button
            type="button"
            onClick={() => setSidebarOpen((o) => !o)}
            className="w-8 h-8 rounded-xl hover:bg-white/10 text-[#F5F3EE]/80 flex items-center justify-center transition cursor-pointer"
            title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            <Menu size={16} />
          </button>
        </div>

        {/* All Tech & AI Button */}
        <button
          type="button"
          onClick={() => setSelectedChannel('ALL')}
          title="All Tech & AI"
          className={`shrink-0 rounded-xl font-mono text-[11px] tracking-wide transition cursor-pointer flex items-center gap-2.5 ${
            sidebarOpen ? 'px-2.5 py-2 justify-between' : 'md:p-1.5 md:justify-center px-3 py-2'
          } ${
            selectedChannel === 'ALL'
              ? 'bg-[#D63B24] text-white font-bold shadow-[0_0_16px_rgba(214,59,36,0.35)]'
              : 'bg-black/50 md:bg-transparent text-[#F5F3EE]/80 hover:bg-white/10 hover:text-white border border-white/10 md:border-0'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center ${
                selectedChannel === 'ALL'
                  ? 'bg-white/20 text-white'
                  : 'bg-white/10 text-[#F5F3EE]'
              }`}
            >
              <Tv size={15} />
            </div>
            {sidebarOpen && <span className="truncate">All Tech &amp; AI</span>}
          </div>
          {sidebarOpen && (
            <span className="text-[9.5px] opacity-75 tabular-nums shrink-0">
              {reels.length}
            </span>
          )}
        </button>

        {/* Channel Avatars + Names */}
        {CURATED_TECH_CHANNELS.map((ch) => {
          const count = reels.filter((r) => r.channelId === ch.id).length;
          const isActive = selectedChannel === ch.id;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => setSelectedChannel(ch.id)}
              title={`${ch.name} · ${ch.topic}`}
              className={`shrink-0 rounded-xl font-mono text-[11px] tracking-wide transition cursor-pointer flex items-center gap-2.5 ${
                sidebarOpen ? 'px-2.5 py-1.5 justify-between' : 'md:p-1.5 md:justify-center px-2.5 py-1.5'
              } ${
                isActive
                  ? 'bg-[#F5F3EE] text-[#121214] font-bold'
                  : 'bg-black/50 md:bg-transparent text-[#F5F3EE]/80 hover:bg-white/10 hover:text-white border border-white/10 md:border-0'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <ChannelAvatar
                  src={ch.avatar}
                  name={ch.name}
                  className={`w-8 h-8 border-2 transition ${
                    isActive
                      ? 'border-[#D63B24] scale-105'
                      : 'border-white/20'
                  }`}
                />
                {sidebarOpen && (
                  <div className="min-w-0 text-left">
                    <div className="truncate">{ch.name}</div>
                    <div
                      className={`hidden md:block text-[8.5px] uppercase tracking-wider truncate ${
                        isActive ? 'text-[#121214]/60' : 'text-[#F5F3EE]/40'
                      }`}
                    >
                      {ch.topic}
                    </div>
                  </div>
                )}
              </div>
              {sidebarOpen && (
                <span className="text-[9.5px] opacity-70 tabular-nums shrink-0">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </aside>

      {/* CENTER: Instagram-Style Continuous Vertical Snap-Scroll Feed (Preloaded Window) */}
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
            // Sliding preloaded iframe window: keeps previous 1 + current + next 2 pre-buffered!
            const shouldMountIframe = idx >= activeIndex - 1 && idx <= activeIndex + 2;
            const isNear = Math.abs(idx - activeIndex) <= 3;

            return (
              <div
                key={reel.videoId}
                ref={(el) => {
                  slideRefs.current[idx] = el;
                }}
                data-index={idx}
                className="relative w-full h-full snap-start snap-always shrink-0 overflow-hidden bg-[#0e0e11]"
              >
                {/* Crisp Thumbnail Layer (instant visual while pre-buffering) */}
                {isNear && (
                  <img
                    src={`https://i.ytimg.com/vi/${reel.videoId}/hqdefault.jpg`}
                    alt={reel.title}
                    className="absolute inset-0 w-full h-full object-cover opacity-85"
                    loading="lazy"
                  />
                )}

                {/* Preloaded Official YouTube Embed (zero reload on scroll & zero reload on mute!) */}
                {shouldMountIframe && (
                  <iframe
                    ref={(el) => {
                      iframeRefs.current[idx] = el;
                    }}
                    key={reel.videoId}
                    src={`https://www.youtube.com/embed/${reel.videoId}?enablejsapi=1&autoplay=${
                      idx === activeIndex ? 1 : 0
                    }&mute=1&loop=1&playlist=${reel.videoId}&playsinline=1&rel=0`}
                    onLoad={() => {
                      if (idx === activeIndex) {
                        sendYTCommand(iframeRefs.current[idx], muted ? 'mute' : 'unMute');
                        sendYTCommand(iframeRefs.current[idx], 'playVideo');
                      }
                    }}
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
            <h2 className="font-serif text-[17px] font-bold leading-snug mb-3">
              {currentReel.title}
            </h2>
            <div className="font-mono text-[11px] text-[#F5F3EE]/80 flex items-center gap-2">
              <ChannelAvatar
                src={currentChannelMeta?.avatar}
                name={currentReel.channel}
                className="w-6 h-6 border border-white/20 text-[8px]"
              />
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

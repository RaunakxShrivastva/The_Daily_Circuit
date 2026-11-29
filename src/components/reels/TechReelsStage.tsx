import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  ChevronUp,
  ChevronDown,
  Volume2,
  VolumeX,
  ExternalLink,
  Plus,
  RefreshCw,
  Tv,
  X,
} from 'lucide-react';
import {
  CURATED_TECH_CHANNELS,
  FALLBACK_TECH_REELS,
  type TechReelItem,
} from '../../data/techReels';

const CUSTOM_REELS_STORAGE_KEY = 'daily_circuit_custom_tech_reels_v1';

function extractYoutubeId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const u = new URL(trimmed);
    if (u.pathname.includes('/shorts/')) {
      const id = u.pathname.split('/shorts/')[1]?.split('/')[0];
      if (id && id.length >= 10) return id;
    }
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '').split('/')[0];
      if (id && id.length >= 10) return id;
    }
    const v = u.searchParams.get('v');
    if (v && v.length >= 10) return v;
  } catch {
    // ignore invalid URL
  }
  return null;
}

export function TechReelsStage() {
  const [liveReels, setLiveReels] = useState<TechReelItem[]>(FALLBACK_TECH_REELS);
  const [customReels, setCustomReels] = useState<TechReelItem[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_REELS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [selectedChannel, setSelectedChannel] = useState<string>('ALL');
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [customUrl, setCustomUrl] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [customChannel, setCustomChannel] = useState('');
  const [addError, setAddError] = useState('');

  const lastWheelRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);

  const fetchLiveFeed = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch('/api/reels');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.reels) && data.reels.length > 0) {
          setLiveReels(data.reels);
        }
      }
    } catch {
      // Fallback curated reels already loaded
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchLiveFeed();
  }, [fetchLiveFeed]);

  const allReels = useMemo(() => {
    const merged = [...customReels, ...liveReels];
    const seen = new Set<string>();
    return merged.filter((r) => {
      if (seen.has(r.videoId)) return false;
      seen.add(r.videoId);
      return true;
    });
  }, [customReels, liveReels]);

  const filteredReels = useMemo(() => {
    if (selectedChannel === 'ALL') return allReels;
    if (selectedChannel === 'CUSTOM') return allReels.filter((r) => r.isCustom);
    return allReels.filter((r) => r.channelId === selectedChannel);
  }, [allReels, selectedChannel]);

  // Clamp activeIndex when channel filter changes
  useEffect(() => {
    setActiveIndex(0);
  }, [selectedChannel]);

  const currentReel = filteredReels[activeIndex] ?? filteredReels[0];

  const goNext = useCallback(() => {
    setActiveIndex((idx) => Math.min(filteredReels.length - 1, idx + 1));
  }, [filteredReels.length]);

  const goPrev = useCallback(() => {
    setActiveIndex((idx) => Math.max(0, idx - 1));
  }, []);

  // Keyboard navigation (ArrowUp / ArrowDown / M for mute)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showAddModal) return;
      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'm' || e.key === 'M') {
        setMuted((m) => !m);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, showAddModal]);

  const handleWheel = (e: React.WheelEvent) => {
    if (showAddModal) return;
    if (Math.abs(e.deltaY) < 18) return;
    const now = Date.now();
    if (now - lastWheelRef.current < 420) return;
    lastWheelRef.current = now;
    if (e.deltaY > 0) goNext();
    else goPrev();
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
    const diff = touchStartYRef.current - endY;
    touchStartYRef.current = null;
    if (Math.abs(diff) > 45) {
      if (diff > 0) goNext();
      else goPrev();
    }
  };

  const handleAddCustomShort = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractYoutubeId(customUrl);
    if (!id) {
      setAddError('Valid YouTube Short URL ya 11-character Video ID paste karein.');
      return;
    }
    const newItem: TechReelItem = {
      videoId: id,
      title: customTitle.trim() || 'Custom Tech & AI Short',
      url: `https://www.youtube.com/shorts/${id}`,
      published: new Date().toISOString(),
      channel: customChannel.trim() || 'My Curated Channel',
      channelId: 'CUSTOM',
      topic: 'Custom Feed',
      isCustom: true,
    };
    const next = [newItem, ...customReels];
    setCustomReels(next);
    try {
      localStorage.setItem(CUSTOM_REELS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    setCustomUrl('');
    setCustomTitle('');
    setCustomChannel('');
    setAddError('');
    setShowAddModal(false);
    setSelectedChannel('ALL');
    setActiveIndex(0);
  };

  return (
    <section
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative w-full min-h-screen pt-[74px] pb-6 px-4 flex flex-col items-center justify-between overflow-hidden select-none"
      aria-label="Curated Tech & AI YouTube Shorts"
    >
      {/* Top Curated Channel Selector Bar (FreeTube-inspired) */}
      <div className="w-full max-w-[920px] flex flex-wrap items-center justify-center gap-1.5 z-20 mb-3">
        <button
          type="button"
          onClick={() => setSelectedChannel('ALL')}
          className={`px-3 py-1 rounded-full font-mono text-[10px] uppercase tracking-wider border transition cursor-pointer ${
            selectedChannel === 'ALL'
              ? 'bg-[#D63B24] border-[#D63B24] text-white shadow-[0_0_16px_rgba(214,59,36,0.35)]'
              : 'bg-black/55 border-white/15 text-[#F5F3EE]/75 hover:border-white/35'
          }`}
        >
          All Tech &amp; AI ({allReels.length})
        </button>

        {CURATED_TECH_CHANNELS.map((ch) => (
          <button
            key={ch.id}
            type="button"
            onClick={() => setSelectedChannel(ch.id)}
            className={`px-3 py-1 rounded-full font-mono text-[10px] tracking-wide border transition cursor-pointer ${
              selectedChannel === ch.id
                ? 'bg-[#F5F3EE] border-[#F5F3EE] text-[#121214] font-bold'
                : 'bg-black/55 border-white/15 text-[#F5F3EE]/75 hover:border-white/35'
            }`}
          >
            {ch.name}
          </button>
        ))}

        {customReels.length > 0 && (
          <button
            type="button"
            onClick={() => setSelectedChannel('CUSTOM')}
            className={`px-3 py-1 rounded-full font-mono text-[10px] tracking-wide border transition cursor-pointer ${
              selectedChannel === 'CUSTOM'
                ? 'bg-amber-400 border-amber-400 text-black font-bold'
                : 'bg-black/55 border-amber-400/35 text-amber-300 hover:border-amber-400'
            }`}
          >
            Custom ({customReels.length})
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-mono text-[10px] bg-white/10 hover:bg-white/20 border border-white/20 text-[#F5F3EE] transition cursor-pointer"
          title="Add a Tech/AI YouTube Short to your custom feed"
        >
          <Plus size={11} />
          <span>Add Short</span>
        </button>

        <button
          type="button"
          onClick={fetchLiveFeed}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-mono text-[10px] bg-black/55 hover:bg-black/80 border border-white/15 text-[#F5F3EE]/75 transition cursor-pointer"
          title="Refresh latest Shorts from YouTube RSS"
        >
          <RefreshCw size={11} className={isRefreshing ? 'animate-spin' : ''} />
          <span>Sync</span>
        </button>
      </div>

      {/* Main 9:16 Vertical Shorts Stage */}
      <div className="flex-1 w-full flex items-center justify-center gap-4 sm:gap-6 z-20 min-h-0">
        {currentReel ? (
          <>
            {/* Left Info Card (Desktop only) */}
            <div className="hidden lg:flex flex-col justify-between w-[240px] p-4 rounded-2xl bg-black/55 border border-white/12 backdrop-blur-md text-[#F5F3EE]">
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

            {/* Center 9:16 Vertical YouTube Shorts Frame */}
            <div
              className="relative rounded-[28px] overflow-hidden bg-black border border-white/20 shadow-[0_24px_70px_rgba(0,0,0,0.85)]"
              style={{
                height: 'min(74vh, 660px)',
                aspectRatio: '9 / 16',
              }}
            >
              <iframe
                key={`${currentReel.videoId}-${muted ? 'm' : 'u'}`}
                src={`https://www.youtube.com/embed/${currentReel.videoId}?autoplay=1&mute=${
                  muted ? 1 : 0
                }&loop=1&playlist=${currentReel.videoId}&playsinline=1&rel=0`}
                title={currentReel.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="w-full h-full border-0"
              />

              {/* Top Overlay Pill (Channel + Index) */}
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
                <span className="px-2.5 py-1 rounded-full bg-black/75 border border-white/15 font-mono text-[9.5px] font-semibold text-[#F5F3EE]">
                  {currentReel.channel}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-black/75 border border-white/15 font-mono text-[9px] text-[#F5F3EE]/80 tabular-nums">
                  {activeIndex + 1} / {filteredReels.length}
                </span>
              </div>

              {/* Mobile / Compact Bottom Attribution Strip */}
              <div className="lg:hidden absolute bottom-12 left-3 right-3 p-2.5 rounded-xl bg-black/75 border border-white/12 pointer-events-auto">
                <div className="font-serif text-[12.5px] font-bold text-[#F5F3EE] leading-snug line-clamp-2">
                  {currentReel.title}
                </div>
                <div className="mt-1 flex items-center justify-between font-mono text-[9px] text-[#F5F3EE]/70">
                  <span>{currentReel.topic}</span>
                  <a
                    href={currentReel.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-amber-300"
                  >
                    <span>YouTube</span>
                    <ExternalLink size={10} />
                  </a>
                </div>
              </div>
            </div>

            {/* Right Vertical Controls Rail */}
            <div className="flex flex-col items-center gap-2.5">
              <button
                type="button"
                onClick={goPrev}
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
                onClick={goNext}
                disabled={activeIndex >= filteredReels.length - 1}
                className="w-10 h-10 rounded-full bg-[#D63B24] hover:bg-[#ef4444] disabled:opacity-30 border border-white/15 text-white flex items-center justify-center transition cursor-pointer shadow-[0_0_16px_rgba(214,59,36,0.4)]"
                title="Next Reel (↓)"
                aria-label="Next Reel"
              >
                <ChevronDown size={18} />
              </button>
            </div>
          </>
        ) : (
          <div className="font-mono text-xs text-[#F5F3EE]/70">
            No Shorts found for this channel.
          </div>
        )}
      </div>

      {/* Bottom Keyboard / Scroll Hint */}
      <div className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-[#F5F3EE]/45 z-20 mt-2">
        SCROLL · SWIPE · ↑ / ↓ TO FLIP TECH REELS · M TO MUTE
      </div>

      {/* Add Custom Short Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowAddModal(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleAddCustomShort}
            className="w-full max-w-md rounded-2xl bg-[#151412] border border-white/15 p-5 text-[#F5F3EE] shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold">Add Tech / AI YouTube Short</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-full hover:bg-white/10 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <p className="font-mono text-[10px] text-[#F5F3EE]/60">
              Official YouTube Short URL paste karein—aapke local custom feed mein add ho jayega.
            </p>
            <input
              type="text"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="https://www.youtube.com/shorts/..."
              className="w-full px-3 py-2 rounded-lg bg-black/60 border border-white/15 font-mono text-xs text-white focus:outline-none focus:border-[#D63B24]"
              required
            />
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Title (optional)"
              className="w-full px-3 py-2 rounded-lg bg-black/60 border border-white/15 font-mono text-xs text-white focus:outline-none focus:border-[#D63B24]"
            />
            <input
              type="text"
              value={customChannel}
              onChange={(e) => setCustomChannel(e.target.value)}
              placeholder="Channel name (optional)"
              className="w-full px-3 py-2 rounded-lg bg-black/60 border border-white/15 font-mono text-xs text-white focus:outline-none focus:border-[#D63B24]"
            />
            {addError && <p className="font-mono text-[10px] text-red-400">{addError}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-3 py-1.5 rounded-lg font-mono text-xs bg-white/10 hover:bg-white/15 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg font-mono text-xs font-bold bg-[#D63B24] hover:bg-[#ef4444] text-white cursor-pointer"
              >
                Add to Feed
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  ArrowLeft,
  BookOpen,
  ExternalLink,
  Pause,
  Play,
  Sparkles,
  X,
  Cpu,
  Layers,
} from 'lucide-react';
import {
  RESEARCH_PAPERS,
  type ResearchPaperDeconstruction,
} from '../../data/researchPapers';

interface ResearchStageProps {
  onBackToHome?: () => void;
}

const DEFAULT_ACCENTS = ['#E42B1A', '#3B82F6', '#10B981'];
const DEFAULT_CATEGORIES = ['SPARSE MOE', 'KV CACHE', 'DECODING'];

function getPaperMeta(paper: ResearchPaperDeconstruction, index: number) {
  return {
    accent: paper.accent || DEFAULT_ACCENTS[index % DEFAULT_ACCENTS.length],
    category: paper.category || DEFAULT_CATEGORIES[index % DEFAULT_CATEGORIES.length],
    arxivUrl:
      paper.arxivUrl ||
      `https://arxiv.org/abs/${paper.arxivId.replace(/^arXiv:/i, '')}`,
  };
}

export function ResearchStage({ onBackToHome }: ResearchStageProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const galleryRef = useRef<HTMLDivElement>(null);
  const previewWrapRef = useRef<HTMLDivElement>(null);

  const [autoRotate, setAutoRotate] = useState(true);
  const [hoveredPaper, setHoveredPaper] = useState<{
    paper: ResearchPaperDeconstruction;
    accent: string;
    category: string;
  } | null>(null);
  const [selectedPaper, setSelectedPaper] = useState<{
    paper: ResearchPaperDeconstruction;
    accent: string;
    category: string;
    arxivUrl: string;
  } | null>(null);

  const count = 72;
  const radius = 410;
  const tilt = 55;
  const itemWidth = 64;
  const itemHeight = 88;
  const autoRotateSpeed = 3.2;

  const optsRef = useRef({ autoRotate, autoRotateSpeed, parallax: true, tilt });
  useEffect(() => {
    optsRef.current = { autoRotate, autoRotateSpeed, parallax: true, tilt };
  }, [autoRotate]);

  const dragDistanceRef = useRef(0);

  useEffect(() => {
    const root = rootRef.current;
    const gallery = galleryRef.current;
    if (!root || !gallery) return;

    const items = gsap.utils.toArray<HTMLElement>(
      gallery.querySelectorAll('[data-ring-item]')
    );
    if (items.length === 0) return;

    const angleIncrement = 360 / items.length;
    const baseAngles = items.map((_, i) => i * angleIncrement - 90);

    // Seat each paper card on the tilted 3D ring (VengeanceUI CircularGallery geometry)
    items.forEach((item, i) => {
      gsap.set(item, {
        rotationY: 50,
        rotationZ: baseAngles[i],
        transformOrigin: `50% ${radius}px`,
      });
    });
    gsap.set(gallery, { rotationY: 0 });

    const fitRing = () => {
      const { width, height } = root.getBoundingClientRect();
      if (!width || !height) return;
      const scale = Math.min(
        1.05,
        (width - 48) / (radius * 2.2),
        (height - 96) / (radius * 1.65)
      );
      gsap.set(gallery, { scale: Math.max(0.28, scale) });
    };
    const resizeObserver = new ResizeObserver(fitRing);
    resizeObserver.observe(root);
    fitRing();

    if (previewWrapRef.current) {
      gsap.set(previewWrapRef.current, { opacity: 0, scale: 0.96 });
    }

    const setZ = items.map((item) => gsap.quickSetter(item, 'rotationZ', 'deg'));

    // Entrance animation: ring settles into tilt + cards bloom in randomly
    gsap.fromTo(
      gallery,
      { rotationX: optsRef.current.tilt + 16, opacity: 0 },
      {
        rotationX: optsRef.current.tilt,
        opacity: 1,
        duration: 1.35,
        ease: 'power3.out',
      }
    );
    gsap.from(items, {
      opacity: 0,
      duration: 0.55,
      ease: 'power1.out',
      stagger: { amount: 0.45, from: 'random' },
    });

    let current = 0;
    let target = 0;
    let dragging = false;
    let lastX = 0;
    let isInViewport = true;
    let isPageVisible = !document.hidden;
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = reducedMotionQuery.matches;

    const tick = () => {
      if (!isInViewport || !isPageVisible) return;
      const { autoRotate: auto, autoRotateSpeed: speed } = optsRef.current;
      if (auto && !reducedMotion && !dragging) {
        target += (speed / 60) * gsap.ticker.deltaRatio();
      }
      current += (target - current) * 0.055;
      for (let i = 0; i < setZ.length; i++) {
        setZ[i](baseAngles[i] + current);
      }
    };
    gsap.ticker.add(tick);

    const visibilityObserver = new IntersectionObserver(
      ([entry]) => {
        isInViewport = entry.isIntersecting;
      },
      { rootMargin: '160px' }
    );
    const onVisibilityChange = () => {
      isPageVisible = !document.hidden;
    };
    const onReducedMotionChange = (event: MediaQueryListEvent) => {
      reducedMotion = event.matches;
    };
    visibilityObserver.observe(root);
    document.addEventListener('visibilitychange', onVisibilityChange);
    reducedMotionQuery.addEventListener('change', onReducedMotionChange);

    const onPointerDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest('button, a, [data-modal]')) return;
      dragging = true;
      lastX = e.clientX;
      dragDistanceRef.current = 0;
      root.style.cursor = 'grabbing';
    };

    const onPointerMove = (e: PointerEvent) => {
      if (optsRef.current.parallax) {
        const rect = root.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        gsap.to(gallery, {
          rotationX: optsRef.current.tilt + py * 3.5,
          rotationY: px * 3.5,
          duration: 1.4,
          ease: 'power2.out',
          overwrite: 'auto',
        });
      }
      if (dragging) {
        const dx = e.clientX - lastX;
        dragDistanceRef.current += Math.abs(dx);
        target += dx * 0.32;
        lastX = e.clientX;
      }
    };

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      root.style.cursor = 'grab';
    };

    const onWheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest('[data-modal]')) return;
      const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      target += delta * 0.08;
    };

    root.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', endDrag);
    root.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      gsap.ticker.remove(tick);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      reducedMotionQuery.removeEventListener('change', onReducedMotionChange);
      root.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', endDrag);
      root.removeEventListener('wheel', onWheel);
      gsap.killTweensOf(gallery);
    };
  }, []);

  const handleCardEnter = (
    paper: ResearchPaperDeconstruction,
    accent: string,
    category: string
  ) => {
    setHoveredPaper({ paper, accent, category });
    if (previewWrapRef.current) {
      gsap.to(previewWrapRef.current, {
        opacity: 1,
        scale: 1,
        duration: 0.2,
        ease: 'power2.out',
        overwrite: true,
      });
    }
  };

  const handleCardLeave = () => {
    if (previewWrapRef.current) {
      gsap.to(previewWrapRef.current, {
        opacity: 0,
        scale: 0.96,
        duration: 0.25,
        ease: 'power1.out',
        overwrite: true,
      });
    }
  };

  return (
    <section
      ref={rootRef}
      className="relative w-full h-screen select-none overflow-hidden [perspective:1500px] bg-transparent"
      style={{ cursor: 'grab' }}
      aria-label="Research Paper Circular 3D Gallery"
    >
      {/* Ambient Botanical Oil Painting Backdrop + Deep Studio Vignette */}
      <div
        className="fixed inset-0 z-0 pointer-events-none bg-cover bg-center bg-no-repeat opacity-75"
        style={{ backgroundImage: "url('/images/main_bg.webp')" }}
      />
      <div
        className="fixed inset-0 z-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(11, 10, 14, 0.45) 0%, rgba(9, 9, 12, 0.80) 58%, rgba(5, 5, 8, 0.96) 100%)',
        }}
      />

      {/* Top Floating Editorial Header Bar (Clears Mac Notch Navbar) */}
      <div className="relative z-30 pt-16 sm:pt-18 px-4 sm:px-8 flex items-center justify-between gap-3 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-black/55 backdrop-blur-xl border border-white/12 shadow-lg">
          <Sparkles size={13} className="text-[#E42B1A]" />
          <span className="font-mono text-[10.5px] font-semibold tracking-[0.16em] uppercase text-[#F4EFE6]">
            Research Paper Gallery
          </span>
          <span className="hidden sm:inline font-mono text-[10px] text-[#8E8E93] border-l border-white/15 pl-2.5">
            {RESEARCH_PAPERS.length} ARXIV PAPERS · DRAG OR SCROLL TO SPIN
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/55 hover:bg-white/10 backdrop-blur-xl border border-white/12 font-mono text-[10.5px] uppercase tracking-wider text-[#F4EFE6]/90 transition cursor-pointer"
          >
            {autoRotate ? <Pause size={11} /> : <Play size={11} />}
            <span>{autoRotate ? 'Pause Ring' : 'Spin Ring'}</span>
          </button>

          {onBackToHome && (
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/55 hover:bg-white/10 backdrop-blur-xl border border-white/12 font-mono text-[10.5px] uppercase tracking-wider text-[#F4EFE6] transition cursor-pointer"
            >
              <ArrowLeft size={12} />
              <span className="hidden sm:inline">Broadsheet</span>
            </button>
          )}
        </div>
      </div>

      {/* Center Preview Card (Tracks Hovered Paper on the Ring) */}
      <div
        ref={previewWrapRef}
        className="pointer-events-none absolute left-1/2 top-[52%] z-20 w-[340px] sm:w-[410px] max-w-[88vw] -translate-x-1/2 -translate-y-1/2 rounded-[24px] p-5 sm:p-6 opacity-0 bg-[#101014]/82 backdrop-blur-2xl border border-white/15 shadow-[0_28px_70px_rgba(0,0,0,0.85)]"
      >
        {hoveredPaper && (
          <>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.15em] text-[#F4EFE6]/90">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: hoveredPaper.accent }}
                />
                {hoveredPaper.category}
              </span>
              <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-white/[0.07] border border-white/10 text-amber-300">
                {hoveredPaper.paper.arxivId}
              </span>
            </div>

            <h2 className="font-serif text-[18px] sm:text-[20px] leading-snug font-semibold text-[#F4EFE6] mb-2 line-clamp-2">
              {hoveredPaper.paper.title}
            </h2>

            <p className="font-mono text-[10px] text-[#8E8E93] mb-3">
              {hoveredPaper.paper.authors} · {hoveredPaper.paper.date}
            </p>

            <p className="text-[12.5px] leading-relaxed text-neutral-300 mb-3.5 line-clamp-3">
              {hoveredPaper.paper.coreIdea}
            </p>

            <div className="flex items-center justify-between pt-2.5 border-t border-white/10 font-mono text-[10px]">
              <span className="text-emerald-400 font-semibold">
                {hoveredPaper.paper.metricBadge}
              </span>
              <span className="text-[#8E8E93]">Click card to inspect ↗</span>
            </div>
          </>
        )}
      </div>

      {/* Subtle Idle Hint in Center when no card is hovered */}
      {!hoveredPaper && !selectedPaper && (
        <div className="pointer-events-none absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 z-0 text-center opacity-55">
          <BookOpen size={22} className="mx-auto mb-2 text-[#F4EFE6]/50" />
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#F4EFE6]/60">
            Hover a Paper · Drag to Spin
          </p>
        </div>
      )}

      {/* 3D Tilted Circular Ring of Research Paper Covers */}
      <div
        ref={galleryRef}
        className="absolute left-1/2 top-[16%] z-10 -translate-x-1/2 [transform-style:preserve-3d]"
      >
        {Array.from({ length: count }).map((_, i) => {
          const paperIdx = i % RESEARCH_PAPERS.length;
          const paper = RESEARCH_PAPERS[paperIdx];
          const meta = getPaperMeta(paper, paperIdx);

          return (
            <div
              key={i}
              data-ring-item
              onMouseEnter={() =>
                handleCardEnter(paper, meta.accent, meta.category)
              }
              onMouseLeave={handleCardLeave}
              onClick={() => {
                if (dragDistanceRef.current < 8) {
                  setSelectedPaper({
                    paper,
                    accent: meta.accent,
                    category: meta.category,
                    arxivUrl: meta.arxivUrl,
                  });
                }
              }}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[4px] bg-[#F4EFE6] text-[#151412] shadow-lg shadow-black/40 ring-1 ring-black/20 [transform-style:preserve-3d] transition-[transform,filter] duration-300 hover:scale-115 hover:brightness-105 cursor-pointer"
              style={{ width: itemWidth, height: itemHeight, margin: 10 }}
            >
              {/* Miniature Research Paper Cover Layout */}
              <div
                className="h-1.5 w-full"
                style={{ backgroundColor: meta.accent }}
              />
              <div className="p-1.5 flex flex-col justify-between h-[calc(100%-6px)]">
                <div>
                  <div className="font-mono text-[5.5px] font-bold tracking-wider uppercase text-neutral-500 truncate">
                    {paper.arxivId.replace('arXiv:', '')}
                  </div>
                  <div className="font-serif text-[7px] font-bold leading-[1.15] text-[#151412] line-clamp-3 mt-0.5">
                    {paper.title}
                  </div>
                </div>

                {/* Printed Manuscript Rule Lines */}
                <div className="space-y-[2px] opacity-40">
                  <div className="h-[1px] w-full bg-neutral-700" />
                  <div className="h-[1px] w-4/5 bg-neutral-700" />
                  <div className="h-[1px] w-3/5 bg-neutral-700" />
                </div>

                <div
                  className="font-mono text-[5px] font-semibold uppercase tracking-wider truncate"
                  style={{ color: meta.accent }}
                >
                  {meta.category}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edge Vignette for Peripheral Depth */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-20 bg-[radial-gradient(circle_at_50%_48%,transparent_55%,rgba(5,5,8,0.68))]"
      />

      {/* Bottom Quick-Select Paper Strip */}
      <div className="pointer-events-none absolute bottom-5 left-0 right-0 z-30 flex justify-center px-4">
        <div className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-xl border border-white/12 overflow-x-auto max-w-full shadow-xl">
          {RESEARCH_PAPERS.slice(0, 6).map((p, idx) => {
            const meta = getPaperMeta(p, idx);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() =>
                  setSelectedPaper({
                    paper: p,
                    accent: meta.accent,
                    category: meta.category,
                    arxivUrl: meta.arxivUrl,
                  })
                }
                className="px-2.5 py-1 rounded-full font-mono text-[10px] text-[#F4EFE6]/80 hover:text-white hover:bg-white/10 transition whitespace-nowrap cursor-pointer flex items-center gap-1.5"
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: meta.accent }}
                />
                <span>{p.title.split(':')[0]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Full Paper Anatomy Inspector Modal */}
      {selectedPaper && (
        <div
          data-modal
          onClick={() => setSelectedPaper(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            data-modal
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-[26px] bg-[#101014]/92 backdrop-blur-2xl border border-white/15 p-6 sm:p-8 text-[#F4EFE6] shadow-[0_32px_90px_rgba(0,0,0,0.9)]"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="px-2.5 py-0.5 rounded-full font-mono text-[10px] font-semibold uppercase tracking-wider text-white"
                  style={{ backgroundColor: selectedPaper.accent }}
                >
                  {selectedPaper.category}
                </span>
                <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-white/[0.08] border border-white/12 text-amber-300">
                  {selectedPaper.paper.arxivId}
                </span>
                <span className="font-mono text-[11px] text-emerald-400">
                  {selectedPaper.paper.metricBadge}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPaper(null)}
                aria-label="Close paper inspector"
                className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/15 border border-white/12 flex items-center justify-center text-[#8E8E93] hover:text-white transition cursor-pointer shrink-0"
              >
                <X size={15} />
              </button>
            </div>

            <h2 className="font-serif text-2xl sm:text-3xl font-bold leading-tight text-[#F4EFE6] mb-2">
              {selectedPaper.paper.title}
            </h2>
            <p className="font-mono text-[11px] text-[#8E8E93] mb-5">
              {selectedPaper.paper.authors} · {selectedPaper.paper.date}
            </p>

            {/* Abstract TL;DR */}
            <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 mb-5">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8E8E93] mb-1.5">
                Abstract TL;DR
              </div>
              <p className="text-[13.5px] leading-relaxed text-neutral-200">
                {selectedPaper.paper.abstractTLDR}
              </p>
            </div>

            {/* Physical Machine Analogy */}
            <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 mb-5 flex items-start gap-3">
              <Cpu size={18} className="text-amber-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-amber-300">
                  Physical Machine Analogy
                </div>
                <div className="font-serif text-[16px] font-semibold text-[#F4EFE6] mt-0.5">
                  {selectedPaper.paper.physicalMachineName}
                </div>
                <div className="font-mono text-[10.5px] text-[#8E8E93]">
                  {selectedPaper.paper.physicalMachineSubtitle}
                </div>
              </div>
            </div>

            {/* Key Specs Grid */}
            <div className="grid grid-cols-2 gap-2.5 mb-5">
              {selectedPaper.paper.specRows.map((row) => (
                <div
                  key={row.label}
                  className="p-3 rounded-xl bg-white/[0.03] border border-white/8"
                >
                  <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#8E8E93]">
                    {row.label}
                  </div>
                  <div className="font-mono text-[12px] font-semibold text-[#F4EFE6] mt-0.5">
                    {row.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Breakdown Layers */}
            {selectedPaper.paper.breakdownLayers.length > 0 && (
              <div className="mb-6 space-y-2.5">
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#8E8E93]">
                  <Layers size={12} />
                  <span>Architecture Breakdown</span>
                </div>
                {selectedPaper.paper.breakdownLayers.map((layer) => (
                  <div
                    key={layer.title}
                    className="p-3.5 rounded-xl bg-white/[0.03] border border-white/8"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-mono text-[11.5px] font-semibold text-[#F4EFE6]">
                        {layer.title}
                      </span>
                      <span className="font-mono text-[9.5px] text-emerald-400">
                        {layer.deltaNote}
                      </span>
                    </div>
                    <p className="text-[12px] text-neutral-300 leading-relaxed">
                      {layer.description}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Footer Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => setSelectedPaper(null)}
                className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/12 font-mono text-[11px] uppercase tracking-wider text-[#F4EFE6] transition cursor-pointer"
              >
                Close
              </button>
              <a
                href={selectedPaper.arxivUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E42B1A] hover:bg-[#E42B1A]/90 font-mono text-[11px] uppercase tracking-wider text-white transition"
              >
                <span>Read on arXiv</span>
                <ExternalLink size={12} />
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

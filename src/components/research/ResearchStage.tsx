import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  ArrowLeft,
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
import { TopographyBackground } from './TopographyBackground';
import { ScrollDissolveReveal } from './ScrollDissolveReveal';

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

/**
 * Pre-renders each research paper cover onto a lightweight offscreen canvas once.
 * Using a single <img> per ring card eliminates 600+ nested DOM nodes and text
 * re-rasterization during 3D rotation, locking the ring at 60/120fps.
 */
function renderPaperCoverDataUrl(
  paper: ResearchPaperDeconstruction,
  accent: string,
  category: string
): string {
  if (typeof document === 'undefined') return '';
  const w = 180;
  const h = 248;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Warm archival paper base
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#f7f3ea');
  bg.addColorStop(1, '#eae2d2');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Top category color bar
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, w, 14);

  // Subtle paper border
  ctx.strokeStyle = 'rgba(21, 20, 18, 0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);

  // arXiv ID
  ctx.fillStyle = '#52525b';
  ctx.font = 'bold 13px monospace';
  ctx.fillText(paper.arxivId.replace(/^arXiv:/i, ''), 14, 38);

  // Divider rule
  ctx.fillStyle = 'rgba(21, 20, 18, 0.18)';
  ctx.fillRect(14, 48, w - 28, 1.5);

  // Paper Title (wrapped cleanly to 4 lines)
  ctx.fillStyle = '#151412';
  ctx.font = 'bold 17px Georgia, serif';
  const words = paper.title.split(' ');
  let line = '';
  let y = 74;
  let lineCount = 0;
  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    if (ctx.measureText(testLine).width > w - 28 && n > 0) {
      ctx.fillText(line.trim(), 14, y);
      line = words[n] + ' ';
      y += 21;
      lineCount++;
      if (lineCount >= 4) break;
    } else {
      line = testLine;
    }
  }
  if (lineCount < 4 && line.trim()) {
    ctx.fillText(line.trim(), 14, y);
  }

  // Printed abstract schematic lines
  ctx.fillStyle = 'rgba(21, 20, 18, 0.22)';
  for (let i = 0; i < 4; i++) {
    const lw = i === 3 ? w * 0.55 : w - 28;
    ctx.fillRect(14, 174 + i * 10, lw, 2.5);
  }

  // Bottom category stamp
  ctx.fillStyle = accent;
  ctx.font = 'bold 12px monospace';
  ctx.fillText(category, 14, h - 18);

  return canvas.toDataURL('image/png');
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
    arxivUrl: string;
  } | null>(null);
  const [selectedPaper, setSelectedPaper] = useState<{
    paper: ResearchPaperDeconstruction;
    accent: string;
    category: string;
    arxivUrl: string;
  } | null>(null);

  const paperCacheRef = useRef<
    Map<
      string,
      {
        abstract?: string;
        authors?: string;
        sections: { heading: string; paragraphs: string[] }[];
        pdfUrl?: string;
        htmlUrl?: string;
      }
    >
  >(new Map());
  const [fullPaper, setFullPaper] = useState<{
    abstract?: string;
    authors?: string;
    sections: { heading: string; paragraphs: string[] }[];
    pdfUrl?: string;
    htmlUrl?: string;
  } | null>(null);
  const [loadingPaper, setLoadingPaper] = useState(false);

  useEffect(() => {
    if (!selectedPaper) {
      setFullPaper(null);
      setLoadingPaper(false);
      return;
    }
    const arxivId = selectedPaper.paper.arxivId.replace(/^arXiv:/i, '');
    const cached = paperCacheRef.current.get(arxivId);
    if (cached) {
      setFullPaper(cached);
      setLoadingPaper(false);
      return;
    }
    let cancelled = false;
    setLoadingPaper(true);
    setFullPaper(null);
    fetch(`/api/paper?id=${encodeURIComponent(arxivId)}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        const normalized = {
          abstract: data?.abstract,
          authors: data?.authors,
          sections: Array.isArray(data?.sections) ? data.sections : [],
          pdfUrl: data?.pdfUrl,
          htmlUrl: data?.htmlUrl,
        };
        paperCacheRef.current.set(arxivId, normalized);
        setFullPaper(normalized);
        setLoadingPaper(false);
      })
      .catch(() => {
        if (!cancelled) setLoadingPaper(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedPaper]);

  // Pre-render the 12 paper cover textures once
  const paperCovers = useMemo(() => {
    return RESEARCH_PAPERS.map((paper, idx) => {
      const meta = getPaperMeta(paper, idx);
      return {
        paper,
        ...meta,
        coverSrc: renderPaperCoverDataUrl(paper, meta.accent, meta.category),
      };
    });
  }, []);

  // VengeanceUI CircularGallery exact geometry
  const count = 108;
  const radius = 400;
  const tilt = 55;
  const itemWidth = 48;
  const itemHeight = 66;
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

    items.forEach((item, i) => {
      gsap.set(item, {
        rotationY: 50,
        rotationZ: baseAngles[i],
        transformOrigin: `50% ${radius}px`,
        force3D: true,
      });
    });
    gsap.set(gallery, { rotationY: 0, force3D: true });

    const fitRing = () => {
      const { width, height } = root.getBoundingClientRect();
      if (!width || !height) return;
      const scale = Math.min(
        1.08,
        (width - 48) / (radius * 2.15),
        (height - 64) / (radius * 1.6)
      );
      gsap.set(gallery, { scale: Math.max(0.28, scale) });
    };
    const resizeObserver = new ResizeObserver(fitRing);
    resizeObserver.observe(root);
    fitRing();

    if (previewWrapRef.current) {
      gsap.set(previewWrapRef.current, { opacity: 0, scale: 0.97 });
    }

    // Zero-GC quickSetters for 120fps ring rotation + quickTo for smooth parallax
    const setZ = items.map((item) => gsap.quickSetter(item, 'rotationZ', 'deg'));
    const rotXTo = gsap.quickTo(gallery, 'rotationX', {
      duration: 0.9,
      ease: 'power2.out',
    });
    const rotYTo = gsap.quickTo(gallery, 'rotationY', {
      duration: 0.9,
      ease: 'power2.out',
    });

    // Entrance settle
    gsap.fromTo(
      gallery,
      { rotationX: optsRef.current.tilt + 14, opacity: 0 },
      {
        rotationX: optsRef.current.tilt,
        opacity: 1,
        duration: 1.1,
        ease: 'power3.out',
      }
    );
    gsap.from(items, {
      opacity: 0,
      duration: 0.5,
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
      current += (target - current) * 0.06;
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
        rotXTo(optsRef.current.tilt + py * 3);
        rotYTo(px * 3);
      }
      if (dragging) {
        const dx = e.clientX - lastX;
        dragDistanceRef.current += Math.abs(dx);
        target += dx * 0.3;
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
      target += delta * 0.07;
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

  const showPreviewCard = (item: (typeof paperCovers)[number]) => {
    setHoveredPaper(item);
    if (previewWrapRef.current) {
      gsap.to(previewWrapRef.current, {
        opacity: 1,
        scale: 1,
        duration: 0.15,
        ease: 'power2.out',
        overwrite: true,
      });
    }
  };

  const hidePreviewCard = () => {
    if (previewWrapRef.current) {
      gsap.to(previewWrapRef.current, {
        opacity: 0,
        scale: 0.97,
        duration: 0.22,
        ease: 'power1.out',
        overwrite: true,
      });
    }
  };

  return (
    <div className="w-full relative bg-black">
      {/* 1. Starting Scroll Dissolve Reveal Intro (VengeanceUI WebGL Sobel + FBM Shader) */}
      <ScrollDissolveReveal
        imageFront="/images/research_greek_atelier.webp"
        imageBack="/images/research_quantum_core.webp"
      >
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/80" />
        <div className="pointer-events-none absolute inset-x-0 bottom-10 z-20 flex flex-col items-center gap-3 px-4 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-black/65 border border-white/15 font-mono text-[10px] uppercase tracking-[0.2em] text-amber-300">
            <Sparkles size={11} className="text-[#E42B1A]" />
            <span>Visual Paper Anatomy · Research Archive</span>
          </div>
          <button
            type="button"
            onClick={() =>
              document
                .getElementById('research-gallery-ring')
                ?.scrollIntoView({ behavior: 'smooth' })
            }
            className="pointer-events-auto px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 font-mono text-[10px] uppercase tracking-wider text-white transition cursor-pointer"
          >
            3D Paper Gallery ↓
          </button>
        </div>
      </ScrollDissolveReveal>

      {/* 2. Interactive 3D Circular Research Paper Gallery + TopographyBackground */}
      <section
        id="research-gallery-ring"
        ref={rootRef}
        className="relative w-full h-screen touch-none select-none overflow-hidden [perspective:1500px] bg-black"
        style={{ cursor: 'grab' }}
        aria-label="Research Paper Circular 3D Gallery"
      >
      {/* Interactive Topographic Contour Background */}
      <TopographyBackground
        levels={16}
        speed={1}
        scale={1}
        peak={1}
        interactive={true}
      />
      {/* Top Floating Header Bar (Clears Mac Notch Navbar) */}
      <div className="relative z-30 pt-16 sm:pt-18 px-4 sm:px-8 flex items-center justify-between gap-3 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#111114]/90 border border-white/12 shadow-lg">
          <Sparkles size={13} className="text-[#E42B1A]" />
          <span className="font-mono text-[10.5px] font-semibold tracking-[0.16em] uppercase text-[#F4EFE6]">
            Research Paper Gallery
          </span>
          <span className="hidden sm:inline font-mono text-[10px] text-[#8E8E93] border-l border-white/15 pl-2.5">
            {RESEARCH_PAPERS.length} ARXIV PAPERS · HOVER TO PREVIEW
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#111114]/90 hover:bg-white/10 border border-white/12 font-mono text-[10.5px] uppercase tracking-wider text-[#F4EFE6]/90 transition cursor-pointer"
          >
            {autoRotate ? <Pause size={11} /> : <Play size={11} />}
            <span>{autoRotate ? 'Pause Ring' : 'Spin Ring'}</span>
          </button>

          {onBackToHome && (
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#111114]/90 hover:bg-white/10 border border-white/12 font-mono text-[10.5px] uppercase tracking-wider text-[#F4EFE6] transition cursor-pointer"
            >
              <ArrowLeft size={12} />
              <span className="hidden sm:inline">Broadsheet</span>
            </button>
          )}
        </div>
      </div>

      {/* Center Preview Card — Pops up smoothly in the middle of the ring on Hover (VengeanceUI style) */}
      <div
        ref={previewWrapRef}
        className="pointer-events-none absolute left-1/2 top-1/2 z-20 w-[340px] sm:w-[390px] max-w-[82vw] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-2xl opacity-0 bg-[#121216] border border-white/15 shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
      >
        {hoveredPaper && (
          <>
            <div
              className="h-1.5 w-full"
              style={{ backgroundColor: hoveredPaper.accent }}
            />
            <div className="p-5">
              <div className="flex items-center justify-between gap-2 mb-2">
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

              <h2 className="font-serif text-[18px] sm:text-[19px] leading-snug font-semibold text-[#F4EFE6] mb-1.5 line-clamp-2">
                {hoveredPaper.paper.title}
              </h2>

              <p className="font-mono text-[10px] text-[#8E8E93] mb-2.5">
                {hoveredPaper.paper.authors} · {hoveredPaper.paper.date}
              </p>

              <p className="text-[12px] leading-relaxed text-neutral-300 mb-3 line-clamp-3">
                {hoveredPaper.paper.coreIdea}
              </p>

              <div className="flex items-center justify-between pt-2.5 border-t border-white/10 font-mono text-[10px]">
                <span className="text-emerald-400 font-semibold">
                  {hoveredPaper.paper.metricBadge}
                </span>
                <span className="text-[#8E8E93]">Click to read full paper ↗</span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* 3D Tilted Circular Ring (Pure single <img> per card for locked 120fps) */}
      <div
        ref={galleryRef}
        className="absolute left-1/2 top-[14%] z-10 -translate-x-1/2 [transform-style:preserve-3d]"
      >
        {Array.from({ length: count }).map((_, i) => {
          const item = paperCovers[i % paperCovers.length];
          return (
            <div
              key={i}
              data-ring-item
              onMouseEnter={() => showPreviewCard(item)}
              onMouseLeave={hidePreviewCard}
              onClick={() => {
                if (dragDistanceRef.current < 8) {
                  setSelectedPaper(item);
                }
              }}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[3px] bg-[#f5f0e4] ring-1 ring-white/20 [transform-style:preserve-3d] cursor-pointer"
              style={{ width: itemWidth, height: itemHeight, margin: 10 }}
            >
              <img
                src={item.coverSrc}
                alt={item.paper.title}
                draggable={false}
                className="h-full w-full object-cover transition-transform duration-200 hover:scale-110"
              />
            </div>
          );
        })}
      </div>

      {/* Edge Vignette */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-20 bg-[radial-gradient(circle_at_50%_45%,transparent_60%,rgba(5,5,5,0.6))]"
      />

      {/* Full Real Research Paper Reader Modal */}
      {selectedPaper && (
        <div
          data-modal
          data-lenis-prevent
          onClick={() => setSelectedPaper(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overscroll-contain"
        >
          <div
            data-modal
            data-lenis-prevent
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[88vh] overflow-y-auto overscroll-contain rounded-[24px] bg-[#101014] border border-white/15 p-6 sm:p-8 text-[#F4EFE6] shadow-2xl"
          >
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
            <p className="font-mono text-[11px] text-[#8E8E93] mb-6">
              {fullPaper?.authors || selectedPaper.paper.authors} · {selectedPaper.paper.date}
            </p>

            {/* Real Abstract */}
            <div className="p-4 sm:p-5 rounded-2xl bg-white/[0.04] border border-white/10 mb-6">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-amber-300 mb-2">
                Abstract
              </div>
              <p className="text-[14px] leading-relaxed text-neutral-200">
                {fullPaper?.abstract || selectedPaper.paper.abstractTLDR}
              </p>
            </div>

            {/* Full Paper Sections fetched live from arXiv */}
            {loadingPaper && (
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/8 mb-6 font-mono text-[11px] text-neutral-400">
                Loading full research paper from arXiv…
              </div>
            )}

            {!loadingPaper && fullPaper && fullPaper.sections.length > 0 && (
              <div className="space-y-6 mb-8">
                {fullPaper.sections.map((sec, idx) => (
                  <section key={idx} className="space-y-2.5">
                    <h3 className="font-serif text-lg sm:text-xl font-semibold text-[#F4EFE6] border-b border-white/10 pb-1.5">
                      {sec.heading}
                    </h3>
                    {sec.paragraphs.map((p, pIdx) => (
                      <p
                        key={pIdx}
                        className="text-[13.5px] sm:text-[14px] leading-relaxed text-neutral-300"
                      >
                        {p}
                      </p>
                    ))}
                  </section>
                ))}
              </div>
            )}

            {!loadingPaper && fullPaper && fullPaper.sections.length === 0 && (
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/8 mb-6 text-[12.5px] text-neutral-400">
                Full HTML version is not hosted on arXiv for this paper — you can open the full PDF directly below.
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => setSelectedPaper(null)}
                className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/12 font-mono text-[11px] uppercase tracking-wider text-[#F4EFE6] transition cursor-pointer"
              >
                Close
              </button>
              <a
                href={fullPaper?.pdfUrl || selectedPaper.paper.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/[0.08] hover:bg-white/15 border border-white/15 font-mono text-[11px] uppercase tracking-wider text-[#F4EFE6] transition"
              >
                <span>Open PDF</span>
                <ExternalLink size={12} />
              </a>
              <a
                href={selectedPaper.arxivUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E42B1A] hover:bg-[#E42B1A]/90 font-mono text-[11px] uppercase tracking-wider text-white transition"
              >
                <span>arXiv Abstract</span>
                <ExternalLink size={12} />
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
    </div>
  );
}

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
import { PaperAnatomyView } from './PaperAnatomyView';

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
  const [readerMode, setReaderMode] = useState<'pdf' | 'anatomy'>('pdf');
  const [customQuery, setCustomQuery] = useState('');
  const [loadingCustom, setLoadingCustom] = useState(false);
  const [customError, setCustomError] = useState<string | null>(null);
  const pdfSectionRef = useRef<HTMLElement>(null);

  const handleSelectPaper = (item: {
    paper: ResearchPaperDeconstruction;
    accent: string;
    category: string;
    arxivUrl: string;
  }) => {
    setSelectedPaper(item);
    setReaderMode('pdf');
    window.setTimeout(() => {
      pdfSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleAnalyzeCustomPaper = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustomError(null);
    const match = customQuery.trim().match(/(\d{4}\.\d{4,5}(?:v\d+)?)/i);
    if (!match) {
      setCustomError('Enter valid arXiv ID or URL (e.g. 2401.04088)');
      return;
    }
    const cleanId = match[1].replace(/v\d+$/i, '');
    setLoadingCustom(true);
    try {
      const res = await fetch(`/api/paper?id=${encodeURIComponent(cleanId)}`);
      const data = await res.json();
      const abstract = data?.abstract || 'Loaded directly from arXiv.';
      const customPaper: ResearchPaperDeconstruction = {
        id: `custom-${cleanId}`,
        arxivId: `arXiv:${cleanId}`,
        arxivUrl: `https://arxiv.org/abs/${cleanId}`,
        pdfUrl: `https://arxiv.org/pdf/${cleanId}`,
        category: 'Custom arXiv',
        accent: '#E42B1A',
        title: data?.title || `arXiv:${cleanId}`,
        authors: data?.authors || 'arXiv Authors',
        date: data?.published ? data.published.slice(0, 7) : 'arXiv',
        coreIdea: abstract.slice(0, 220) + (abstract.length > 220 ? '…' : ''),
        metricBadge: `arXiv:${cleanId}`,
        status: 'verified',
        abstractTLDR: abstract,
      };
      setCustomQuery('');
      handleSelectPaper({
        paper: customPaper,
        accent: '#E42B1A',
        category: 'Custom arXiv',
        arxivUrl: customPaper.arxivUrl,
      });
    } catch {
      setCustomError('Could not load arXiv paper');
    } finally {
      setLoadingCustom(false);
    }
  };

  const handleUploadLocalPdf = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const blobUrl = URL.createObjectURL(file);
    const cleanTitle = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ');
    const customPaper: ResearchPaperDeconstruction = {
      id: `local-${Date.now()}`,
      arxivId: 'LOCAL PDF',
      arxivUrl: blobUrl,
      pdfUrl: blobUrl,
      category: 'Uploaded Paper',
      accent: '#2563EB',
      title: cleanTitle || 'Uploaded Research Paper',
      authors: 'Local Document',
      date: new Date().toISOString().slice(0, 10),
      coreIdea: `Uploaded local PDF "${file.name}" for side-by-side PDF reading and interactive visual study.`,
      metricBadge: `${(file.size / (1024 * 1024)).toFixed(1)} MB PDF`,
      status: 'verified',
      abstractTLDR: `Local PDF document (${file.name}) loaded directly in browser memory. Switch between Original PDF and Visual Anatomy anytime.`,
    };
    e.target.value = '';
    handleSelectPaper({
      paper: customPaper,
      accent: '#2563EB',
      category: 'Uploaded Paper',
      arxivUrl: blobUrl,
    });
  };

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

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <form onSubmit={handleAnalyzeCustomPaper} className="flex items-center gap-1.5">
            <input
              type="text"
              value={customQuery}
              onChange={(e) => setCustomQuery(e.target.value)}
              placeholder="Paste arXiv ID / URL (e.g. 2401.04088)"
              className="w-44 sm:w-56 px-3 py-1.5 rounded-full bg-[#111114]/90 border border-white/15 focus:border-[#E42B1A] outline-none font-mono text-[10.5px] text-[#F4EFE6] placeholder:text-[#8E8E93]"
            />
            <button
              type="submit"
              disabled={loadingCustom}
              className="px-3 py-1.5 rounded-full bg-[#E42B1A] hover:bg-[#E42B1A]/90 font-mono text-[10px] uppercase tracking-wider text-white transition cursor-pointer disabled:opacity-60"
            >
              {loadingCustom ? 'Loading…' : 'Analyze'}
            </button>
          </form>
          <label className="px-3 py-1.5 rounded-full bg-[#111114]/90 hover:bg-white/10 border border-white/15 font-mono text-[10px] uppercase tracking-wider text-[#F4EFE6] transition cursor-pointer">
            Upload PDF
            <input
              type="file"
              accept="application/pdf"
              onChange={handleUploadLocalPdf}
              className="hidden"
            />
          </label>
          {customError && (
            <span className="font-mono text-[10px] text-amber-300">{customError}</span>
          )}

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

      {/* Center Hover Paper Card — Clean archival paper sheet showing what the paper is about */}
      <div
        ref={previewWrapRef}
        className="pointer-events-none absolute left-1/2 top-1/2 z-20 w-[320px] sm:w-[370px] max-w-[82vw] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[6px] opacity-0 bg-[#F6F1E6] text-[#161411] border border-[#D4CCB9] shadow-[0_20px_50px_rgba(0,0,0,0.55)]"
      >
        {hoveredPaper && (
          <div className="p-5">
            <div className="flex items-center justify-between gap-2 pb-2 mb-2.5 border-b border-[#D4CCB9] font-mono text-[10px] uppercase tracking-[0.12em] text-[#5C5447]">
              <span>{hoveredPaper.category}</span>
              <span>{hoveredPaper.paper.arxivId}</span>
            </div>

            <h2 className="font-serif text-[17px] sm:text-[18px] leading-snug font-bold text-[#141210] mb-1.5 line-clamp-2">
              {hoveredPaper.paper.title}
            </h2>

            <p className="font-mono text-[10px] text-[#6B6254] mb-2.5">
              {hoveredPaper.paper.authors} · {hoveredPaper.paper.date}
            </p>

            <p className="font-serif text-[12.5px] leading-relaxed text-[#2C2822] mb-3 line-clamp-3">
              {hoveredPaper.paper.coreIdea}
            </p>

            <div className="flex items-center justify-between pt-2 border-t border-[#D4CCB9] font-mono text-[9.5px] uppercase tracking-wider text-[#5C5447]">
              <span>{hoveredPaper.paper.metricBadge}</span>
              <span className="font-semibold text-[#141210]">Open PDF ↓</span>
            </div>
          </div>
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
                  handleSelectPaper(item);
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

    </section>

    {/* Embedded Original Research Paper PDF Reader (Auto-scrolled to on card click) */}
    {selectedPaper && (
      <section
        id="research-pdf-reader"
        ref={pdfSectionRef}
        className="relative z-40 w-full min-h-screen bg-[#EFEAE0] text-[#151310] border-t border-[#D4CCB9] px-4 sm:px-8 pt-24 pb-16"
      >
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 mb-5 border-b border-[#D4CCB9]">
            <div>
              <div className="flex flex-wrap items-center gap-2.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#5C5447] mb-1.5">
                <span>{selectedPaper.category}</span>
                <span>·</span>
                <span>{selectedPaper.paper.arxivId}</span>
                <span>·</span>
                <span>{selectedPaper.paper.date}</span>
              </div>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#141210] leading-snug">
                {selectedPaper.paper.title}
              </h2>
              <p className="font-mono text-[11px] text-[#6B6254] mt-1">
                {selectedPaper.paper.authors}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="inline-flex rounded-md border border-[#CEC5B3] bg-[#E7E1D4] p-0.5">
                <button
                  type="button"
                  onClick={() => setReaderMode('pdf')}
                  className={`px-3 py-1.5 rounded-[4px] font-mono text-[10.5px] uppercase tracking-wider transition cursor-pointer ${
                    readerMode === 'pdf'
                      ? 'bg-[#141210] text-[#F6F1E6]'
                      : 'text-[#5C5447] hover:text-[#141210]'
                  }`}
                >
                  Original PDF
                </button>
                <button
                  type="button"
                  onClick={() => setReaderMode('anatomy')}
                  className={`px-3 py-1.5 rounded-[4px] font-mono text-[10.5px] uppercase tracking-wider transition cursor-pointer ${
                    readerMode === 'anatomy'
                      ? 'bg-[#E42B1A] text-white'
                      : 'text-[#5C5447] hover:text-[#141210]'
                  }`}
                >
                  Visual Anatomy
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById('research-gallery-ring')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                className="px-3.5 py-2 rounded-md bg-white hover:bg-[#E7E1D4] border border-[#CEC5B3] font-mono text-[10.5px] uppercase tracking-wider text-[#141210] transition cursor-pointer"
              >
                ↑ Back to Gallery
              </button>
              <a
                href={selectedPaper.paper.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#141210] hover:bg-[#2C2822] font-mono text-[10.5px] uppercase tracking-wider text-[#F6F1E6] transition"
              >
                <span>Open PDF</span>
                <ExternalLink size={12} />
              </a>
            </div>
          </div>

          {readerMode === 'pdf' ? (
            <div className="rounded-lg overflow-hidden border border-[#CEC5B3] bg-white shadow-sm">
              <iframe
                key={selectedPaper.paper.pdfUrl}
                src={`${selectedPaper.paper.pdfUrl}#view=FitH`}
                title={selectedPaper.paper.title}
                data-lenis-prevent
                className="w-full h-[84vh] min-h-[680px] border-0 bg-white"
              />
            </div>
          ) : (
            <PaperAnatomyView paper={selectedPaper.paper} />
          )}
        </div>
      </section>
    )}
    </div>
  );
}

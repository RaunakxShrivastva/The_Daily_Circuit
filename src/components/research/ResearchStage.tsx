import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CURATED_STUDIO_PAPERS,
  type StudioNode,
  type StudioPaper,
} from '../../data/researchStudioPapers';
import '../../styles/research-studio.css';
import { ThemeCompareSlider } from './ThemeCompareSlider';
import { getPaperSandboxConfig } from '../../data/paperSandbox';

interface ResearchStageProps {
  onBackToHome?: () => void;
}

interface MmNode {
  id: string;
  kind: 'root' | 'branch' | 'child';
  branch: string;
  linkedNodeId?: string;
  label: string;
  subtitle: string;
  detail: string;
  tech: string;
  color: string;
  x: number;
  y: number;
}

interface MmEdge {
  from: string;
  to: string;
  branch: string;
  color: string;
  linkedNodeId?: string;
}

interface FcNode {
  id: string;
  linkedNodeId: string | null;
  kind: 'process' | 'decision' | 'terminal';
  label: string;
  sub: string;
  desc: string;
  payload: string;
  x: number;
  y: number;
}

interface FcEdge {
  from: string;
  to: string;
  type: 'forward' | 'feedback';
}

const BRANCH_META = [
  { key: 'problem', label: 'Problem', color: '#DC2626', angle: -2.45 },
  { key: 'breakthrough', label: 'Core Breakthrough', color: '#E42B1A', angle: -0.75 },
  { key: 'modules', label: 'Key Modules (3D)', color: '#2563EB', angle: 0.12 },
  { key: 'results', label: 'Key Results', color: '#16A34A', angle: 1.15 },
  { key: 'limitations', label: 'Limitations', color: '#D97706', angle: 2.25 },
] as const;

function splitToSubpoints(text: string, fallback: string): string[] {
  const clean = String(text || fallback || '').trim();
  const parts = clean
    .split(/(?:;|—|\band\b|\bwhile\b|\.\s+)/i)
    .map((s) => s.trim())
    .filter((s) => s.length > 10);
  return parts.length >= 2 ? parts.slice(0, 3) : [clean];
}

function computeLiveMetric(paper: StudioPaper, val: number, breakItMode: boolean): string {
  if (breakItMode) return '⚠ FAILURE MODE ACTIVE';
  if (paper.archetype === 'loop') return `G=${val} · +${(6.5 + val * 0.95).toFixed(1)}% AIME`;
  if (paper.archetype === 'router')
    return `${val}/8 Active · ${Math.round((1 - val / 8) * 100)}% FLOPs Saved`;
  if (paper.archetype === 'pipeline') return `${val} Heads · Parallel O(1)`;
  if (paper.archetype === 'hierarchy') return `Tile ${val} · SRAM Tiled`;
  if (paper.archetype === 'compare') return `Rank r=${val} · Low-Rank Delta`;
  return `${val} ${paper.slider?.unit || ''}`;
}

function getLayoutPositions(paper: StudioPaper) {
  const nodes = paper.nodes;
  const arch = paper.archetype;
  if (arch === 'loop') {
    return [
      { x: -2.3, y: 0.2, z: -0.6 },
      { x: -0.3, y: 0.2, z: -1.5 },
      { x: 1.9, y: 0.2, z: -0.4 },
      { x: 0.2, y: 0.2, z: 1.4 },
    ].slice(0, nodes.length);
  }
  if (arch === 'router') {
    return [
      { x: -2.6, y: 0.2, z: 0.0 },
      { x: -1.0, y: 0.2, z: 0.0 },
      { x: 0.9, y: 0.2, z: 0.0 },
      { x: 2.7, y: 0.2, z: 0.0 },
    ].slice(0, nodes.length);
  }
  if (arch === 'hierarchy') {
    return [
      { x: 0.0, y: 0.1, z: 0.0 },
      { x: 0.0, y: 0.95, z: 0.0 },
      { x: 0.0, y: 1.8, z: 0.0 },
      { x: 2.2, y: 0.95, z: 0.0 },
    ].slice(0, nodes.length);
  }
  if (arch === 'compare') {
    return [
      { x: -1.4, y: 0.2, z: -1.2 },
      { x: -1.4, y: 0.2, z: 1.2 },
      { x: 0.6, y: 0.2, z: 1.2 },
      { x: 2.2, y: 0.2, z: 0.0 },
    ].slice(0, nodes.length);
  }
  return nodes.map((_, i) => ({ x: -2.4 + i * 1.65, y: 0.2, z: 0 }));
}

function getGateLabel(arch: StudioPaper['archetype']): string {
  if (arch === 'loop') return 'Reward == +1?';
  if (arch === 'router') return 'Top-K Gate?';
  if (arch === 'hierarchy') return 'Fits SRAM?';
  if (arch === 'compare') return 'Merge B·A?';
  return 'Next Stage?';
}

export function ResearchStage({ onBackToHome }: ResearchStageProps) {
  const studioRef = useRef<HTMLDivElement>(null);
  const galleryRef = useRef<HTMLElement>(null);
  const workspaceRef = useRef<HTMLElement>(null);
  const anatomyRef = useRef<HTMLElement>(null);
  const cadCanvasRef = useRef<HTMLCanvasElement>(null);
  const mmViewportRef = useRef<HTMLDivElement>(null);
  const fcViewportRef = useRef<HTMLDivElement>(null);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('dc_research_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [papers, setPapers] = useState<StudioPaper[]>(() => [...CURATED_STUDIO_PAPERS]);
  const [galleryQuery, setGalleryQuery] = useState('');
  const [galleryArchetype, setGalleryArchetype] = useState('all');
  const [activePaperId, setActivePaperId] = useState<string | null>(null);

  // PDF Reader state
  const [readerStructuredMode, setReaderStructuredMode] = useState(false);
  const [pdfPage, setPdfPage] = useState(1);
  const [pdfZoom, setPdfZoom] = useState(100);
  const [highlightedPdfSection, setHighlightedPdfSection] = useState<string | null>(null);

  // Math Sandbox state
  const [sandboxParamA, setSandboxParamA] = useState<number>(8);
  const [sandboxParamB, setSandboxParamB] = useState<number>(1);

  // 3D Anatomy & Inspector state
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [depthMode, setDepthMode] = useState<'intuition' | 'technical'>('intuition');
  const [breakItMode, setBreakItMode] = useState(false);
  const [audioGuideOn, setAudioGuideOn] = useState(false);
  const [sliderVal, setSliderVal] = useState(8);
  const [isPlayingStory, setIsPlayingStory] = useState(false);

  // Mindmap state
  const [mmNodes, setMmNodes] = useState<MmNode[]>([]);
  const [mmEdges, setMmEdges] = useState<MmEdge[]>([]);
  const [mmPan, setMmPan] = useState({ x: 0, y: 0 });
  const [mmZoom, setMmZoom] = useState(0.9);
  const [mmCollapsed, setMmCollapsed] = useState<Set<string>>(new Set());
  const [mmFilter, setMmFilter] = useState('all');
  const [mmSelectedId, setMmSelectedId] = useState<string | null>(null);
  const [mmPanning, setMmPanning] = useState(false);

  // Flowchart state
  const [fcNodes, setFcNodes] = useState<FcNode[]>([]);
  const [fcEdges, setFcEdges] = useState<FcEdge[]>([]);
  const [fcActiveIdx, setFcActiveIdx] = useState(0);
  const [fcIsRunning, setFcIsRunning] = useState(true);
  const [fcSpeed, setFcSpeed] = useState(1);
  const [fcPan, setFcPan] = useState({ x: 0, y: 0 });
  const [fcZoom, setFcZoom] = useState(0.92);
  const [fcPanning, setFcPanning] = useState(false);

  // Auto-Generate Modal state
  const [genOpen, setGenOpen] = useState(false);
  const [genArxivInput, setGenArxivInput] = useState('');
  const [genTitleInput, setGenTitleInput] = useState('');
  const [genAbstractInput, setGenAbstractInput] = useState('');
  const [genGeminiKey, setGenGeminiKey] = useState(() => localStorage.getItem('dc_gemini_key') || '');
  const [genGroqKey, setGenGroqKey] = useState(() => localStorage.getItem('dc_groq_key') || '');
  const [genLoading, setGenLoading] = useState(false);

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number>(0);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2300);
  }, []);

  // Audio helpers
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const hoverAudioTimerRef = useRef<number>(0);
  const stopAllAudio = useCallback(() => {
    window.clearTimeout(hoverAudioTimerRef.current);
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }, []);

  const speakNarration = useCallback(
    async (text: string) => {
      if (!text) return;
      stopAllAudio();
      if (genGroqKey && genGroqKey.startsWith('gsk_')) {
        try {
          const res = await fetch('https://api.groq.com/openai/v1/audio/speech', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${genGroqKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              model: 'playai-tts',
              voice: 'Fritz-PlayAI',
              input: text.slice(0, 360),
              response_format: 'mp3',
            }),
          });
          if (res.ok) {
            const blob = await res.blob();
            const audio = new Audio(URL.createObjectURL(blob));
            activeAudioRef.current = audio;
            audio.play();
            return;
          }
        } catch {
          // Fall back to Web Speech API
        }
      }
      if ('speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(text);
        u.rate = 1.04;
        window.speechSynthesis.speak(u);
      }
    },
    [genGroqKey, stopAllAudio]
  );

  const scheduleHoverAudio = useCallback(
    (text: string) => {
      if (!audioGuideOn || !text) return;
      window.clearTimeout(hoverAudioTimerRef.current);
      hoverAudioTimerRef.current = window.setTimeout(() => {
        speakNarration(text);
      }, 450);
    },
    [audioGuideOn, speakNarration]
  );

  const cancelHoverAudio = useCallback(() => {
    window.clearTimeout(hoverAudioTimerRef.current);
  }, []);

  // Persist theme
  useEffect(() => {
    try {
      localStorage.setItem('dc_research_theme', theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  const activePaper = useMemo(
    () => papers.find((p) => p.id === activePaperId) || papers[0],
    [papers, activePaperId]
  );

  const sandboxConfig = useMemo(() => getPaperSandboxConfig(activePaper), [activePaper]);

  useEffect(() => {
    setSandboxParamA(sandboxConfig.paramA.defaultValue);
    setSandboxParamB(sandboxConfig.paramB.defaultValue);
    setHighlightedPdfSection(null);
  }, [activePaper.id, sandboxConfig]);

  const sandboxMetrics = useMemo(
    () => sandboxConfig.compute(sandboxParamA, sandboxParamB),
    [sandboxConfig, sandboxParamA, sandboxParamB]
  );

  const filteredPapers = useMemo(() => {
    const q = galleryQuery.trim().toLowerCase();
    return papers.filter((p) => {
      if (galleryArchetype !== 'all' && p.archetype !== galleryArchetype) return false;
      if (!q) return true;
      return `${p.paperTitle} ${p.authors} ${p.tag} ${p.summary} ${p.archetype}`
        .toLowerCase()
        .includes(q);
    });
  }, [papers, galleryQuery, galleryArchetype]);

  // Build Mindmap & Flowchart graphs for a paper
  const buildMindmapForPaper = useCallback((paper: StudioPaper) => {
    const cx = 740;
    const cy = 380;
    const mm = paper.mindmap;
    const nodes: MmNode[] = [
      {
        id: 'mm-root',
        kind: 'root',
        branch: 'root',
        label: paper.shortTitle,
        subtitle: `${paper.archetype.toUpperCase()} CORE`,
        detail: paper.coreInsight,
        tech: `Nodes: ${paper.nodes.length} | Steps: ${paper.steps.length}`,
        color: '#E42B1A',
        x: cx,
        y: cy,
      },
    ];
    const edges: MmEdge[] = [];

    BRANCH_META.forEach((b) => {
      const bx = cx + Math.cos(b.angle) * 255;
      const by = cy + Math.sin(b.angle) * 190;
      const bId = `mm-branch-${b.key}`;
      nodes.push({
        id: bId,
        kind: 'branch',
        branch: b.key,
        label: b.label,
        subtitle: b.key === 'modules' ? `${paper.nodes.length} 3D Blocks` : 'Click to inspect',
        detail:
          b.key === 'modules'
            ? 'Synced directly with the 3D Isometric CAD stage.'
            : mm[b.key] || paper.coreInsight,
        tech: `Branch: ${b.label}`,
        color: b.color,
        x: bx,
        y: by,
      });
      edges.push({ from: 'mm-root', to: bId, branch: b.key, color: b.color });

      if (b.key === 'modules') {
        paper.nodes.forEach((n, idx) => {
          const ang = b.angle + (idx - (paper.nodes.length - 1) / 2) * 0.42;
          const cId = `mm-mod-${n.id}`;
          nodes.push({
            id: cId,
            kind: 'child',
            branch: b.key,
            linkedNodeId: n.id,
            label: n.label,
            subtitle: n.paperRef || '3D Module',
            detail: `${n.summary} ${n.analogy || ''}`,
            tech: `${n.formula || ''} | ${n.tensors || ''}`,
            color: b.color,
            x: bx + Math.cos(ang) * 230,
            y: by + Math.sin(ang) * 170,
          });
          edges.push({ from: bId, to: cId, branch: b.key, color: b.color, linkedNodeId: n.id });
        });
      } else {
        splitToSubpoints(mm[b.key], paper.coreInsight).forEach((txt, idx) => {
          const ang = b.angle + (idx - 0.5) * 0.48;
          const cId = `mm-sub-${b.key}-${idx}`;
          nodes.push({
            id: cId,
            kind: 'child',
            branch: b.key,
            label: txt.length > 44 ? txt.slice(0, 42) + '…' : txt,
            subtitle: b.label,
            detail: txt,
            tech: `${paper.shortTitle} · ${b.label}`,
            color: b.color,
            x: bx + Math.cos(ang) * 220,
            y: by + Math.sin(ang) * 160,
          });
          edges.push({ from: bId, to: cId, branch: b.key, color: b.color });
        });
      }
    });

    setMmNodes(nodes);
    setMmEdges(edges);
  }, []);

  const buildFlowchartForPaper = useCallback(
    (paper: StudioPaper, val: number) => {
      const pNodes = paper.nodes || [];
      const nodes: FcNode[] = [];
      const edges: FcEdge[] = [];
      const startX = 110;
      const baseY = 205;
      const stepX = 235;

      pNodes.forEach((n, idx) => {
        const isGate = n.shape === 'gate' || (idx === pNodes.length - 1 && pNodes.length >= 3);
        nodes.push({
          id: `fc-${n.id}`,
          linkedNodeId: n.id,
          kind: isGate ? 'decision' : 'process',
          label: isGate ? getGateLabel(paper.archetype) : n.label,
          sub: n.paperRef || `Stage ${idx + 1}`,
          desc: n.summary,
          payload: `Node: ${n.label}\nFormula: ${n.formula || 'y = f(x)'}\nTensor: ${n.tensors || '[B, T, D]'}`,
          x: startX + idx * stepX,
          y: baseY,
        });
      });

      nodes.push({
        id: 'fc-output',
        linkedNodeId: null,
        kind: 'terminal',
        label: 'VERIFIED OUTPUT',
        sub: 'Final Signal',
        desc: paper.coreInsight,
        payload: `Status: READY\nMetric: ${computeLiveMetric(paper, val, false)}`,
        x: startX + pNodes.length * stepX,
        y: baseY,
      });

      for (let i = 0; i < nodes.length - 1; i++) {
        edges.push({ from: nodes[i].id, to: nodes[i + 1].id, type: 'forward' });
      }
      const gateIdx = nodes.findIndex((n) => n.kind === 'decision');
      if (gateIdx > 0) {
        edges.push({
          from: nodes[gateIdx].id,
          to: nodes[Math.max(0, gateIdx - 1)].id,
          type: 'feedback',
        });
      }

      setFcNodes(nodes);
      setFcEdges(edges);
      setFcActiveIdx(0);
    },
    []
  );

  const fitMindmapView = useCallback(() => {
    const vp = mmViewportRef.current;
    if (!vp || vp.clientWidth === 0) return;
    const scale = Math.max(
      0.5,
      Math.min(1.0, Math.min(vp.clientWidth / 1260, vp.clientHeight / 760) * 0.92)
    );
    setMmZoom(scale);
    setMmPan({
      x: vp.clientWidth / 2 - 740 * scale,
      y: vp.clientHeight / 2 - 380 * scale,
    });
  }, []);

  const fitFlowchartView = useCallback(
    (nodeCount?: number) => {
      const vp = fcViewportRef.current;
      if (!vp || vp.clientWidth === 0) return;
      const count = nodeCount ?? fcNodes.length;
      const totalW = Math.max(700, count * 240 + 120);
      const scale = Math.max(0.55, Math.min(1.0, (vp.clientWidth - 40) / totalW));
      setFcZoom(scale);
      setFcPan({
        x: Math.max(20, (vp.clientWidth - totalW * scale) / 2),
        y: vp.clientHeight / 2 - 205 * scale,
      });
    },
    [fcNodes.length]
  );

  const openPaperWorkspace = useCallback(
    (paper: StudioPaper) => {
      setActivePaperId(paper.id);
      setPdfPage(1);
      setPdfZoom(100);
      setReaderStructuredMode(false);
      setActiveStepIdx(0);
      setSelectedNodeId(null);
      setBreakItMode(false);
      const defVal = paper.slider ? paper.slider.default : 8;
      setSliderVal(defVal);
      setIsPlayingStory(false);
      setMmCollapsed(new Set());
      setMmFilter('all');
      setMmSelectedId(null);
      stopAllAudio();

      buildMindmapForPaper(paper);
      buildFlowchartForPaper(paper, defVal);

      window.setTimeout(() => {
        workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        fitMindmapView();
        fitFlowchartView(paper.nodes.length + 1);
      }, 80);
    },
    [buildFlowchartForPaper, buildMindmapForPaper, fitFlowchartView, fitMindmapView, stopAllAudio]
  );

  // Listen for ⌘K Notch Search jumps to a specific paper
  useEffect(() => {
    const onOpenPaper = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      const found = papers.find((p) => p.id === id);
      if (found) openPaperWorkspace(found);
    };
    window.addEventListener('daily-circuit:open-research-paper', onOpenPaper);
    return () => window.removeEventListener('daily-circuit:open-research-paper', onOpenPaper);
  }, [papers, openPaperWorkspace]);

  // Story Walkthrough Auto-Advance
  useEffect(() => {
    if (!activePaperId || !isPlayingStory) return;
    const id = window.setInterval(() => {
      setActiveStepIdx((i) => (i + 1) % activePaper.steps.length);
      setSelectedNodeId(null);
    }, 3200);
    return () => window.clearInterval(id);
  }, [activePaperId, isPlayingStory, activePaper.steps.length]);

  // Flowchart Auto-Advance
  useEffect(() => {
    if (!activePaperId || !fcIsRunning || breakItMode || fcNodes.length === 0) return;
    const ms = Math.round(2200 / fcSpeed);
    const id = window.setInterval(() => {
      setFcActiveIdx((i) => (i + 1) % fcNodes.length);
    }, ms);
    return () => window.clearInterval(id);
  }, [activePaperId, fcIsRunning, breakItMode, fcSpeed, fcNodes.length]);

  // 3D Isometric CAD Canvas Camera & Render Loop
  const camRef = useRef({ yaw: 0.68, pitch: 0.56, zoom: 1.0 });
  const hitboxesRef = useRef<{ id: string; cx: number; cy: number; r: number }[]>([]);
  const hoveredNodeRef = useRef<string | null>(null);
  const cadStateRef = useRef({
    activePaper,
    activeStepIdx,
    selectedNodeId,
    breakItMode,
    sliderVal,
    audioGuideOn,
  });
  cadStateRef.current = {
    activePaper,
    activeStepIdx,
    selectedNodeId,
    breakItMode,
    sliderVal,
    audioGuideOn,
  };

  useEffect(() => {
    if (!activePaperId) return;
    const canvas = cadCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let animTime = 0;
    let isCanvasVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isCanvasVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(canvas);

    const getCssVar = (name: string) =>
      studioRef.current
        ? getComputedStyle(studioRef.current).getPropertyValue(name).trim()
        : '';

    const projectIso = (x: number, y: number, z: number, cx: number, cy: number, scale: number) => {
      const { yaw, pitch: rawPitch } = camRef.current;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const rx = x * cosY - z * sinY;
      const rz = x * sinY + z * cosY;
      const pitch = Math.max(0.25, Math.min(1.15, rawPitch));
      return {
        x: cx + rx * scale,
        y: cy + (rz * Math.sin(pitch) - y * Math.cos(pitch * 0.7)) * scale,
        depth: rz,
      };
    };

    const drawIsoBox = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      cx: number,
      cy: number,
      scale: number,
      isActive: boolean,
      isBroken: boolean,
      label: string,
      isHovered: boolean
    ) => {
      const hw = w / 2;
      const hd = d / 2;
      const pts = [
        projectIso(x - hw, y, z - hd, cx, cy, scale),
        projectIso(x + hw, y, z - hd, cx, cy, scale),
        projectIso(x + hw, y, z + hd, cx, cy, scale),
        projectIso(x - hw, y, z + hd, cx, cy, scale),
        projectIso(x - hw, y + h, z - hd, cx, cy, scale),
        projectIso(x + hw, y + h, z - hd, cx, cy, scale),
        projectIso(x + hw, y + h, z + hd, cx, cy, scale),
        projectIso(x - hw, y + h, z + hd, cx, cy, scale),
      ];

      const topCol = isActive ? (isBroken ? '#B91C1C' : '#E42B1A') : getCssVar('--cad-node-top');
      const leftCol = isActive ? (isBroken ? '#991B1B' : '#C22214') : getCssVar('--cad-node-left');
      const rightCol = isActive
        ? isBroken
          ? '#7F1D1D'
          : '#A41C10'
        : getCssVar('--cad-node-right');
      const stroke = isHovered ? '#E42B1A' : getCssVar('--cad-stroke');

      ctx.beginPath();
      ctx.moveTo(pts[3].x, pts[3].y);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.lineTo(pts[6].x, pts[6].y);
      ctx.lineTo(pts[7].x, pts[7].y);
      ctx.closePath();
      ctx.fillStyle = leftCol;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = isHovered ? 2 : 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(pts[2].x, pts[2].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[5].x, pts[5].y);
      ctx.lineTo(pts[6].x, pts[6].y);
      ctx.closePath();
      ctx.fillStyle = rightCol;
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(pts[4].x, pts[4].y);
      ctx.lineTo(pts[5].x, pts[5].y);
      ctx.lineTo(pts[6].x, pts[6].y);
      ctx.lineTo(pts[7].x, pts[7].y);
      ctx.closePath();
      ctx.fillStyle = topCol;
      ctx.fill();
      ctx.stroke();

      const center = projectIso(x, y + h + 0.12, z, cx, cy, scale);
      if (label) {
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = isActive ? '#FFFFFF' : getCssVar('--cad-text');
        ctx.fillText(label.slice(0, 18), center.x, center.y + 3);
      }

      return { cx: center.x, cy: center.y, r: Math.max(28, w * scale * 0.45) };
    };

    const renderLoop = () => {
      animTime += 0.016;
      const parent = canvas.parentElement;
      if (parent && parent.clientWidth > 0 && parent.clientHeight > 0) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cw = Math.floor(parent.clientWidth * dpr);
        const ch = Math.floor(parent.clientHeight * dpr);
        if (canvas.width !== cw || canvas.height !== ch) {
          canvas.width = cw;
          canvas.height = ch;
        }

        ctx.save();
        ctx.scale(dpr, dpr);
        const vw = parent.clientWidth;
        const vh = parent.clientHeight;
        ctx.clearRect(0, 0, vw, vh);

        const {
          activePaper: paper,
          activeStepIdx: stepIdx,
          selectedNodeId: selId,
          breakItMode: broken,
          sliderVal: sVal,
        } = cadStateRef.current;

        const step = paper.steps[stepIdx] || paper.steps[0];
        const cx = vw * 0.5;
        const cy = vh * 0.56;
        const scale = Math.min(vw, vh) * 0.145 * camRef.current.zoom;

        drawIsoBox(0, -0.15, 0, 7.2, 0.18, 4.4, cx, cy, scale, false, false, '', false);

        const positions = getLayoutPositions(paper);
        const hitboxes: { id: string; cx: number; cy: number; r: number }[] = [];

        for (let i = 0; i < positions.length - 1; i++) {
          const p1 = projectIso(positions[i].x, positions[i].y + 0.35, positions[i].z, cx, cy, scale);
          const p2 = projectIso(
            positions[i + 1].x,
            positions[i + 1].y + 0.35,
            positions[i + 1].z,
            cx,
            cy,
            scale
          );

          ctx.beginPath();
          ctx.setLineDash([5, 5]);
          ctx.lineDashOffset = -animTime * 28;
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = broken ? '#E42B1A' : getCssVar('--cad-stroke');
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.setLineDash([]);

          const t = (animTime * (broken ? 1.8 : 0.65) + i * 0.25) % 1;
          const px = p1.x + (p2.x - p1.x) * t;
          const py = p1.y + (p2.y - p1.y) * t;
          ctx.beginPath();
          ctx.arc(px, py, 4, 0, Math.PI * 2);
          ctx.fillStyle = '#E42B1A';
          ctx.fill();
        }

        const renderList = paper.nodes
          .map((n, idx) => ({
            node: n,
            pos: positions[idx] || { x: 0, y: 0.2, z: 0 },
          }))
          .sort(
            (a, b) =>
              projectIso(a.pos.x, a.pos.y, a.pos.z, cx, cy, scale).depth -
              projectIso(b.pos.x, b.pos.y, b.pos.z, cx, cy, scale).depth
          );

        renderList.forEach(({ node, pos }) => {
          const isActive = selId === node.id || step.activeNodes.includes(node.id);
          const isHovered = hoveredNodeRef.current === node.id;
          const lift = isActive ? 0.28 + Math.sin(animTime * 3) * 0.04 : 0;
          const jitter = broken && isActive ? Math.sin(animTime * 28) * 0.06 : 0;

          if (node.shape === 'rack') {
            const activeK = Math.min(8, Math.max(1, Number(sVal)));
            for (let k = 0; k < 8; k++) {
              const col = k % 4;
              const row = Math.floor(k / 4);
              const ex = pos.x - 0.6 + col * 0.42;
              const ez = pos.z - 0.45 + row * 0.9;
              const expertLit = isActive && k < activeK;
              drawIsoBox(
                ex,
                pos.y + (expertLit ? 0.18 : 0),
                ez,
                0.28,
                expertLit ? 0.65 : 0.42,
                0.28,
                cx,
                cy,
                scale,
                expertLit,
                broken,
                `E${k + 1}`,
                false
              );
            }
            const c = projectIso(pos.x, pos.y + 0.85, pos.z, cx, cy, scale);
            hitboxes.push({ id: node.id, cx: c.x, cy: c.y, r: 52 });
          } else {
            const boxH = node.shape === 'stack' ? Math.min(1.1, 0.45 + sVal * 0.04) : 0.62;
            const hb = drawIsoBox(
              pos.x + jitter,
              pos.y + lift,
              pos.z,
              1.25,
              boxH,
              1.05,
              cx,
              cy,
              scale,
              isActive,
              broken,
              node.label,
              isHovered
            );
            hitboxes.push({ id: node.id, cx: hb.cx, cy: hb.cy, r: hb.r });
          }
        });

        hitboxesRef.current = hitboxes;
        ctx.restore();
      }
      if (isCanvasVisible && !document.hidden) {
        raf = requestAnimationFrame(renderLoop);
      } else {
        raf = window.setTimeout(() => {
          raf = requestAnimationFrame(renderLoop);
        }, 180);
      }
    };

    raf = requestAnimationFrame(renderLoop);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(raf);
      io.disconnect();
    };
  }, [activePaperId]);

  // 3D Canvas Orbit + Click + Hover Audio
  useEffect(() => {
    const canvas = cadCanvasRef.current;
    if (!canvas || !activePaperId) return;
    let dragging = false;
    let sx = 0;
    let sy = 0;
    let oy = 0;
    let op = 0;
    let moved = false;
    let hoverTimer = 0;

    const onDown = (e: MouseEvent) => {
      dragging = true;
      moved = false;
      sx = e.clientX;
      sy = e.clientY;
      oy = camRef.current.yaw;
      op = camRef.current.pitch;
    };

    const onMove = (e: MouseEvent) => {
      if (dragging) {
        const dx = e.clientX - sx;
        const dy = e.clientY - sy;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
        camRef.current.yaw = oy + dx * 0.008;
        camRef.current.pitch = Math.max(0.28, Math.min(1.1, op + dy * 0.006));
        return;
      }
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const hit = hitboxesRef.current.find((hb) => Math.hypot(mx - hb.cx, my - hb.cy) <= hb.r);
      const nextId = hit ? hit.id : null;
      if (nextId !== hoveredNodeRef.current) {
        hoveredNodeRef.current = nextId;
        window.clearTimeout(hoverTimer);
        if (nextId && cadStateRef.current.audioGuideOn) {
          hoverTimer = window.setTimeout(() => {
            const nd = cadStateRef.current.activePaper.nodes.find((n) => n.id === nextId);
            if (nd) speakNarration(`${nd.label}. ${nd.summary}`);
          }, 450);
        }
      }
    };

    const onUp = (e: MouseEvent) => {
      if (!dragging) return;
      dragging = false;
      if (!moved) {
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const hit = hitboxesRef.current.find((hb) => Math.hypot(mx - hb.cx, my - hb.cy) <= hb.r);
        if (hit) {
          setSelectedNodeId(hit.id);
          const fcIdx = fcNodes.findIndex((fn) => fn.linkedNodeId === hit.id);
          if (fcIdx >= 0) setFcActiveIdx(fcIdx);
        }
      }
    };

    canvas.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.clearTimeout(hoverTimer);
      canvas.removeEventListener('mousedown', onDown);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [activePaperId, fcNodes, speakNarration]);

  // Visible Mindmap nodes & selected node
  const visibleMmNodes = useMemo(
    () =>
      mmNodes.filter((n) => {
        if (n.kind === 'root') return true;
        if (mmFilter !== 'all' && n.branch !== mmFilter) return false;
        if (n.kind === 'child' && mmCollapsed.has(n.branch)) return false;
        return true;
      }),
    [mmNodes, mmFilter, mmCollapsed]
  );

  const mmNodeById = useMemo(
    () => new Map(mmNodes.map((n) => [n.id, n])),
    [mmNodes]
  );
  const mmDrawerNode = mmSelectedId ? mmNodeById.get(mmSelectedId) || null : null;

  // Active Inspector data
  const currentStep = activePaper.steps[activeStepIdx] || activePaper.steps[0];
  const selNode: StudioNode | undefined = selectedNodeId
    ? activePaper.nodes.find((n) => n.id === selectedNodeId)
    : undefined;
  const primaryNode =
    selNode ||
    activePaper.nodes.find((n) => currentStep.activeNodes.includes(n.id)) ||
    activePaper.nodes[0];

  // Active Flowchart node
  const curFcIdx = Math.min(Math.max(0, fcActiveIdx), Math.max(0, fcNodes.length - 1));
  const activeFcNode = fcNodes[curFcIdx];
  const fcGateIdx = Math.max(
    1,
    fcNodes.findIndex((n) => n.kind === 'decision')
  );

  // Export PNG Snapshot
  const handleExportPng = () => {
    const cad = cadCanvasRef.current;
    if (!cad) return;
    const out = document.createElement('canvas');
    out.width = 1200;
    out.height = 740;
    const c = out.getContext('2d');
    if (!c) return;
    c.fillStyle = '#F4EFE6';
    c.fillRect(0, 0, out.width, out.height);
    c.strokeStyle = '#141416';
    c.lineWidth = 2;
    c.strokeRect(24, 24, out.width - 48, out.height - 48);
    c.fillStyle = '#E42B1A';
    c.font = '700 13px "JetBrains Mono", monospace';
    c.fillText(`THE DAILY CIRCUIT · RESEARCH · ${activePaper.archetype.toUpperCase()}`, 48, 62);
    c.fillStyle = '#141416';
    c.font = '600 26px "Newsreader", Georgia, serif';
    c.fillText(activePaper.paperTitle.slice(0, 68), 48, 102);
    c.drawImage(cad, 48, 128, 1104, 540);
    const a = document.createElement('a');
    a.download = `${activePaper.id}-card.png`;
    a.href = out.toDataURL('image/png');
    a.click();
    showToast('Exported Archival PNG Snapshot');
  };

  // Download Full Structured Notes (.md)
  const handleDownloadNotes = () => {
    const lines: string[] = [
      `# ${activePaper.paperTitle}`,
      '',
      `- **Authors:** ${activePaper.authors}`,
      activePaper.arxivId ? `- **arXiv:** https://arxiv.org/abs/${activePaper.arxivId}` : '',
      `- **Category:** ${activePaper.tag} (${activePaper.archetype.toUpperCase()})`,
      '',
      `## 1. Executive Summary & Core Insight`,
      activePaper.summary || activePaper.coreInsight,
      '',
      `> **Core Architectural Insight:** ${activePaper.coreInsight}`,
      '',
      `## 2. Four-Pillar Breakdown`,
      `- **Problem:** ${activePaper.mindmap.problem}`,
      `- **Core Breakthrough:** ${activePaper.mindmap.breakthrough || activePaper.coreInsight}`,
      `- **Key Results:** ${activePaper.mindmap.results}`,
      `- **Limitations:** ${activePaper.mindmap.limitations}`,
      '',
      `## 3. Architectural Modules (3D CAD Blocks)`,
      ...activePaper.nodes.flatMap((n, i) => [
        `### ${i + 1}. ${n.label} (${n.paperRef})`,
        `- **Summary:** ${n.summary}`,
        `- **Intuition / Analogy:** ${n.analogy}`,
        `- **Formula:** \`${n.formula}\``,
        `- **Tensor Shape:** \`${n.tensors}\``,
        '',
      ]),
      `## 4. Step-by-Step Execution Walkthrough`,
      ...activePaper.steps.map(
        (st, i) =>
          `${i + 1}. **${st.label}** — ${st.plainEnglish}\n   - *Trace:* \`${st.liveTrace}\``
      ),
      '',
      `## 5. Core Formulation & Reference Implementation (${sandboxConfig.codeFile})`,
      '```',
      sandboxConfig.equation,
      '```',
      '',
      '```python',
      ...sandboxConfig.codeLines,
      '```',
      '',
      `## 6. Failure Mode Analysis (Break It)`,
      `- **${activePaper.breakIt.title}:** ${activePaper.breakIt.reason}`,
      '',
    ].filter((l) => l !== undefined);

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activePaper.id}-full-notes.md`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${activePaper.id}-full-notes.md`);
  };

  // Auto-Generate Modal Handlers
  const handleFetchArxiv = async () => {
    const m = genArxivInput.trim().match(/(\d{4}\.\d{4,5})/);
    if (!m) {
      showToast('Enter a valid arXiv ID like 2312.00752');
      return;
    }
    try {
      const res = await fetch(`/api/paper?id=${encodeURIComponent(m[1])}`);
      const data = await res.json();
      if (data?.title) setGenTitleInput(data.title);
      if (data?.abstract) setGenAbstractInput(data.abstract);
      showToast(`Loaded arXiv:${m[1]}`);
    } catch {
      showToast('Could not auto-fetch arXiv — paste title & abstract');
    }
  };

  const handleRunGenerate = async () => {
    const title = genTitleInput.trim();
    const abs = genAbstractInput.trim();
    if (!title || !abs) {
      showToast('Please enter both title and abstract');
      return;
    }

    if (genGeminiKey.trim()) localStorage.setItem('dc_gemini_key', genGeminiKey.trim());
    if (genGroqKey.trim()) localStorage.setItem('dc_groq_key', genGroqKey.trim());

    setGenLoading(true);
    let parsed: any = null;

    if (genGeminiKey.trim()) {
      try {
        const prompt = `Convert this research paper into strict JSON ONLY:
Title: ${title}
Abstract: ${abs}
Return JSON with:
{"shortTitle":"...","tag":"...","archetype":"loop|router|pipeline|hierarchy|compare","summary":"...","coreInsight":"...","slider":{"label":"SCALE","min":1,"max":16,"default":8,"unit":"units"},"breakIt":{"title":"...","reason":"..."},"nodes":[{"id":"n1","label":"...","shape":"slab|stack|gate|rack","paperRef":"Sec 2","summary":"...","analogy":"...","formula":"...","tensors":"..."}],"steps":[{"label":"...","activeNodes":["n1"],"plainEnglish":"...","liveTrace":"..."}],"mindmap":{"problem":"...","breakthrough":"...","results":"...","limitations":"..."}}`;
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${genGeminiKey.trim()}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: 'application/json' },
            }),
          }
        );
        const data = await res.json();
        const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (txt) parsed = JSON.parse(txt);
      } catch {
        // Fall back to deterministic builder below
      }
    }

    if (!parsed) {
      // Deterministic abstract-aware parser (avoids generic placeholder text)
      const sentences = abs
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 20);
      const sProblem =
        sentences.find((s) => /however|limit|bottleneck|challeng|prior|expensive|slow/i.test(s)) ||
        sentences[0] ||
        `Addresses core scaling and efficiency challenges in ${title.split(':')[0]}.`;
      const sMethod =
        sentences.find((s) => /propose|introduce|present|develop|design|novel|method/i.test(s)) ||
        sentences[1] ||
        sentences[0] ||
        abs.slice(0, 180);
      const sResult =
        sentences.find((s) => /\d+%|\d+x|\d+×|outperform|achiev|improv|faster|speedup/i.test(s)) ||
        sentences[sentences.length - 1] ||
        abs.slice(0, 160);

      const mechMatch = abs.match(
        /\b(attention|transformer|diffusion|mamba|ssm|quantization|moe|mixture-of-experts|reinforcement learning|grpo|lora|verifier|routing|kv cache|flashattention|distillation|pruning)\b/i
      );
      const mechName = mechMatch ? mechMatch[1].toUpperCase() : 'CORE MECHANISM';
      const metricMatch = abs.match(/\b(\d+(?:\.\d+)?(?:%|×|x|B|M|ms|TFLOPs))\b/);
      const keyMetric = metricMatch ? metricMatch[1] : '2.0×';

      parsed = {
        shortTitle: title.split(':')[0].slice(0, 22),
        tag: `${mechName} · ARXIV`,
        archetype: /state|scan|sequence|pipeline|layer/i.test(abs)
          ? 'pipeline'
          : /route|expert|gate|sparse/i.test(abs)
            ? 'router'
            : /loop|iterat|policy|reward|search/i.test(abs)
              ? 'loop'
              : 'compare',
        summary: sMethod.slice(0, 190),
        coreInsight: `${sMethod.slice(0, 155)} (Key gain: ${keyMetric})`,
        slider: { label: 'SCALE FACTOR', min: 1, max: 16, default: 8, unit: 'units' },
        breakIt: {
          title: `${mechName} Bypassed`,
          reason: `Disabling ${mechName.toLowerCase()} reverts throughput and accuracy back toward the baseline described in the paper.`,
        },
        nodes: [
          {
            id: 'encode',
            label: 'INPUT ENCODER',
            shape: 'slab',
            paperRef: 'Sec 2 · Input',
            summary: sProblem.slice(0, 140),
            analogy: `Prepares structured representations before ${mechName.toLowerCase()} processing.`,
            formula: 'x_0 = Embed(input)',
            tensors: '[B, T, D]',
          },
          {
            id: 'mechanism',
            label: mechName.slice(0, 18),
            shape: 'stack',
            paperRef: 'Sec 3 · Method',
            summary: sMethod.slice(0, 140),
            analogy: `The paper’s primary ${mechName.toLowerCase()} engine driving ${keyMetric} improvement.`,
            formula: 'h = F_proposed(x_0)',
            tensors: '[B, T, D]',
          },
          {
            id: 'verify',
            label: 'OPTIMIZATION GATE',
            shape: 'gate',
            paperRef: 'Sec 3.2 · Gate',
            summary: 'Selects, normalizes, or routes features according to the paper objective.',
            analogy: 'Quality & efficiency checkpoint preventing wasted compute.',
            formula: 'g = Gate(h; θ)',
            tensors: '[B, T, K]',
          },
          {
            id: 'output',
            label: `OUTPUT (${keyMetric})`,
            shape: 'slab',
            paperRef: 'Sec 4 · Eval',
            summary: sResult.slice(0, 140),
            analogy: `Delivers the measured ${keyMetric} benchmark gain reported in the paper.`,
            formula: 'y = Out(g ⊙ h)',
            tensors: '[B, T, V]',
          },
        ],
        steps: [
          {
            label: '1. Problem & Input',
            activeNodes: ['encode'],
            plainEnglish: sProblem.slice(0, 130),
            liveTrace: `Loaded input tensor [B, T, D] for ${title.split(':')[0]}`,
          },
          {
            label: `2. ${mechName}`,
            activeNodes: ['encode', 'mechanism'],
            plainEnglish: sMethod.slice(0, 130),
            liveTrace: `Executing ${mechName} transformation → h [B, T, D]`,
          },
          {
            label: '3. Gate & Filter',
            activeNodes: ['mechanism', 'verify'],
            plainEnglish: 'Optimization gate enforces the paper’s structural constraint.',
            liveTrace: `Gate active · scaling factor applied`,
          },
          {
            label: '4. Verified Output',
            activeNodes: ['verify', 'output'],
            plainEnglish: sResult.slice(0, 130),
            liveTrace: `Output converged · reported metric ${keyMetric}`,
          },
        ],
        mindmap: {
          problem: sProblem.slice(0, 160),
          breakthrough: sMethod.slice(0, 160),
          results: sResult.slice(0, 160),
          limitations:
            sentences.find((s) => /future|limit|trade-off|depend|cost/i.test(s))?.slice(0, 150) ||
            'Performance depends on task domain, context budget, and hardware Precision.',
        },
      };
    }

    const arxivMatch = genArxivInput.trim().match(/(\d{4}\.\d{4,5})/);
    const newPaper: StudioPaper = {
      id: `paper-${Date.now()}`,
      paperTitle: title,
      authors: 'Generated Entry · 2026',
      arxivId: arxivMatch ? arxivMatch[1] : '',
      pdfUrl: arxivMatch ? `https://arxiv.org/pdf/${arxivMatch[1]}` : '',
      totalPages: 14,
      ...parsed,
    };

    setPapers((prev) => [newPaper, ...prev]);
    setGenOpen(false);
    setGenLoading(false);
    openPaperWorkspace(newPaper);
    showToast(`Added "${newPaper.shortTitle}"`);
  };

  const totalPages = activePaper.totalPages || 16;
  const pdfHref =
    activePaper.pdfUrl ||
    (activePaper.arxivId ? `https://arxiv.org/pdf/${activePaper.arxivId}` : 'https://arxiv.org');
  const showStructured = readerStructuredMode || !activePaper.pdfUrl;

  return (
    <div
      ref={studioRef}
      data-theme={theme}
      className="research-studio relative z-10 min-h-screen w-full flex flex-col"
    >
      {/* =====================================================================
          1. ULTRA-CLEAN HOME HERO (RESEARCH WORDMARK + THEME + BACK)
         ===================================================================== */}
      <section
        id="homeHero"
        className="relative min-h-screen w-full flex flex-col items-center justify-center px-6 paper-grain border-b border-hairline select-none"
      >
        <div className="absolute top-20 left-5 sm:left-7 z-20">
          {onBackToHome && (
            <button
              type="button"
              onClick={onBackToHome}
              className="h-9 px-3.5 rounded-full surface-panel hover-surface border border-hairline font-mono text-[10.5px] font-semibold uppercase tracking-wider text-ink transition cursor-pointer"
            >
              ← Broadsheet
            </button>
          )}
        </div>

        <div className="absolute top-20 right-5 sm:right-7 z-20">
          <ThemeCompareSlider theme={theme} onChange={setTheme} size="hero" />
        </div>

        <div className="text-center max-w-4xl mx-auto">
          <h1 className="font-serif font-normal text-[56px] sm:text-[88px] md:text-[116px] tracking-[0.06em] leading-none text-ink">
            RESEARCH
          </h1>
          <div className="w-10 h-[2px] bg-vermilion mx-auto mt-6" />
        </div>

        <button
          type="button"
          onClick={() => galleryRef.current?.scrollIntoView({ behavior: 'smooth' })}
          aria-label="Enter Research Paper Gallery"
          className="scroll-cue-float absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 text-muted hover:text-ink transition cursor-pointer"
        >
          <span className="font-mono text-[9.5px] tracking-[0.22em] uppercase">INDEX</span>
          <span className="font-mono text-[12px] leading-none text-vermilion">↓</span>
        </button>
      </section>

      {/* =====================================================================
          2. RESEARCH PAPER GALLERY (SWISS EDITORIAL ARCHIVAL NEWSPRINT CARDS)
         ===================================================================== */}
      <section
        id="gallerySection"
        ref={galleryRef}
        className="min-h-screen w-full max-w-[1440px] mx-auto px-4 sm:px-7 py-16 sm:py-20 flex flex-col justify-center space-y-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-hairline">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <svg
                className="w-5 h-5 rounded-[5px] shrink-0"
                viewBox="0 0 40 40"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <rect
                  x="0.5"
                  y="0.5"
                  width="39"
                  height="39"
                  rx="9.5"
                  fill="#F4EFE6"
                  stroke="#141416"
                  strokeOpacity="0.2"
                />
                <path
                  d="M8.5 10.5H15.8C20.5 10.5 23.2 13.4 23.2 18.2C23.2 21.8 21.6 24.4 18.8 25.4L13.2 29.5H8.5V10.5ZM13.2 14.5V22.1H15.6C17.6 22.1 18.7 20.6 18.7 18.3C18.7 16 17.6 14.5 15.6 14.5H13.2Z"
                  fill="#141416"
                />
                <path
                  d="M18.6 18.8C18.6 13.8 22.1 10.5 27.2 10.5H31.5V14.8H27.4C24.8 14.8 23.3 16.4 23.3 20C23.3 23.6 24.8 25.2 27.4 25.2H31.5V29.5H27.2C22.1 29.5 18.6 26.2 18.6 21.2V18.8Z"
                  fill="#141416"
                />
                <path d="M25.6 18.1H32.1L30.1 22.1H23.6L25.6 18.1Z" fill="#E42B1A" />
              </svg>
              <span className="font-mono text-[10px] font-bold tracking-[0.18em] uppercase text-vermilion">
                Research Paper Gallery · CURATED ARCHIVE
              </span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-ink leading-tight">
              Research Paper Index
            </h2>
            <p className="text-[13.5px] text-ink-2 mt-1 max-w-2xl">
              Select any paper to read its PDF in an Apple Preview-style reader above and explore
              its interactive 3D CAD anatomy, radial mindmap, and execution flowchart directly below.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={galleryQuery}
              onChange={(e) => setGalleryQuery(e.target.value)}
              placeholder="Search papers, labs, or topics..."
              className="h-9 w-full sm:w-56 px-3 rounded-lg surface-panel border border-hairline text-[12.5px] text-ink placeholder:text-muted focus:outline-none focus:border-vermilion"
            />
            <select
              value={galleryArchetype}
              onChange={(e) => setGalleryArchetype(e.target.value)}
              aria-label="Filter by 3D Archetype"
              className="h-9 px-2.5 rounded-lg surface-panel border border-hairline font-mono text-[10.5px] font-semibold text-ink cursor-pointer focus:outline-none focus:border-vermilion"
            >
              <option value="all">All Archetypes</option>
              <option value="loop">Loop (RL / Reasoning)</option>
              <option value="router">Router (MoE)</option>
              <option value="pipeline">Pipeline (Attention / SSM)</option>
              <option value="hierarchy">Hierarchy (Memory / Tiling)</option>
              <option value="compare">Compare (LoRA / Alignment)</option>
            </select>
            <button
              type="button"
              onClick={() => setGenOpen(true)}
              className="h-9 px-3.5 rounded-lg bg-vermilion hover:opacity-95 text-white font-mono text-[10.5px] font-semibold cursor-pointer transition shadow-sm"
            >
              + Auto-Generate Paper
            </button>
          </div>
        </div>

        {filteredPapers.length === 0 ? (
          <div className="surface-panel border border-hairline rounded-xl p-10 text-center space-y-2">
            <div className="font-serif text-xl text-ink">No matching papers in archive</div>
            <p className="text-[13px] text-muted">
              Try another keyword or click <strong>+ Auto-Generate Paper</strong> to add a new one.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredPapers.map((p, idx) => {
              const isSelected = p.id === activePaperId;
              return (
                <article
                  key={p.id}
                  onClick={() => openPaperWorkspace(p)}
                  className={`surface-panel card-shadow border ${
                    isSelected
                      ? 'border-vermilion ring-2 ring-[#E42B1A]/20'
                      : 'border-hairline hover:border-[var(--border-strong)]'
                  } rounded-xl p-5 flex flex-col justify-between gap-4 transition cursor-pointer`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] px-2 py-0.5 rounded bg-[#E42B1A]/10 text-vermilion border border-[#E42B1A]/25">
                        {p.archetype.toUpperCase()} · {p.tag || 'RESEARCH'}
                      </span>
                      <span className="font-mono text-[10px] text-muted">
                        NO. {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>

                    <h3 className="font-serif text-[20px] font-medium text-ink leading-snug">
                      {p.paperTitle}
                    </h3>

                    <div className="font-mono text-[10px] text-muted">
                      {p.authors}
                      {p.arxivId ? ` · arXiv:${p.arxivId}` : ''}
                    </div>

                    <p className="text-[13px] text-ink-2 leading-relaxed">
                      {p.summary || p.coreInsight}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-hairline flex items-center justify-between gap-2">
                    <span className="font-mono text-[9.5px] uppercase tracking-wider text-muted">
                      PDF + 3D + MINDMAP + FLOW
                    </span>
                    <span className="font-mono text-[10.5px] font-bold text-vermilion">
                      Read &amp; Explore →
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* =====================================================================
          3. DEDICATED PAPER WORKSPACE
         ===================================================================== */}
      {activePaperId && (
        <section
          id="paperWorkspace"
          ref={workspaceRef}
          className="w-full border-t-2 border-[#E42B1A]/40 surface-canvas"
        >
          {/* Sticky Mini-Bar positioned cleanly below LiquidGlassNavbar */}
          <div className="sticky top-[62px] z-30 px-3 sm:px-6 pt-2">
            <div className="apple-chrome border border-hairline rounded-xl shadow-sm px-3 sm:px-5 h-11 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    stopAllAudio();
                    galleryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="h-7 px-2.5 rounded-md surface-elevated hover-surface border border-hairline font-mono text-[10px] font-semibold text-ink cursor-pointer shrink-0"
                >
                  ← Gallery
                </button>
                <a
                  href="#applePdfViewer"
                  className="hidden sm:inline-flex h-7 px-2.5 rounded-md surface-elevated hover-surface border border-hairline font-mono text-[10px] font-semibold text-ink-2 hover:text-ink items-center shrink-0"
                >
                  ↑ Back to PDF
                </a>
                <span className="font-serif text-[14px] sm:text-[15px] font-medium text-ink truncate ml-1">
                  {activePaper.shortTitle}
                </span>
              </div>

              <nav
                aria-label="Workspace Sections"
                className="hidden md:flex items-center gap-1 font-mono text-[10px] font-semibold"
              >
                <a
                  href="#anatomySection"
                  className="px-2.5 py-1 rounded-md surface-elevated hover-surface border border-hairline text-ink hover:text-vermilion transition"
                >
                  3D Anatomy
                </a>
                <a
                  href="#mindmapSection"
                  className="px-2.5 py-1 rounded-md surface-elevated hover-surface border border-hairline text-ink hover:text-vermilion transition"
                >
                  Mindmap
                </a>
                <a
                  href="#flowchartSection"
                  className="px-2.5 py-1 rounded-md surface-elevated hover-surface border border-hairline text-ink hover:text-vermilion transition"
                >
                  Flowchart
                </a>
                <a
                  href="#mathCodeSection"
                  className="px-2.5 py-1 rounded-md surface-elevated hover-surface border border-hairline text-ink hover:text-vermilion transition"
                >
                  Math &amp; Code
                </a>
              </nav>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const next = !audioGuideOn;
                    setAudioGuideOn(next);
                    if (!next) stopAllAudio();
                    showToast(next ? 'Hover Audio Guide ON' : 'Hover Audio Guide OFF');
                  }}
                  className="h-7 px-2.5 rounded-md surface-elevated hover-surface border border-hairline font-mono text-[10px] font-semibold text-ink flex items-center gap-1 cursor-pointer transition"
                >
                  <span>🔊</span>
                  <span className="hidden sm:inline">Audio:</span>
                  <span className={audioGuideOn ? 'text-vermilion font-bold' : 'text-muted'}>
                    {audioGuideOn ? 'ON' : 'OFF'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !breakItMode;
                    setBreakItMode(next);
                    showToast(next ? '⚠ Failure Simulation Active' : 'Normal Flow Restored');
                  }}
                  className={
                    breakItMode
                      ? 'h-7 px-2.5 rounded-md bg-vermilion text-white border border-vermilion font-mono text-[10px] font-bold flex items-center gap-1 cursor-pointer broken-pulse'
                      : 'h-7 px-2.5 rounded-md surface-elevated hover-surface border border-hairline font-mono text-[10px] font-semibold text-ink flex items-center gap-1 cursor-pointer'
                  }
                >
                  <span>⚠</span>
                  <span className="hidden sm:inline">Break It</span>
                </button>
                <ThemeCompareSlider theme={theme} onChange={setTheme} size="compact" />
              </div>
            </div>
          </div>

          <div className="w-full px-3 sm:px-6 pt-2">
            {/* 3A. APPLE PREVIEW PDF VIEWER */}
            <section className="min-h-[calc(100vh-116px)] flex flex-col pt-3 pb-4 border-b border-hairline scroll-mt-[116px]">
              <div
                id="applePdfViewer"
                className="flex-1 surface-panel border border-hairline rounded-2xl overflow-hidden card-shadow flex flex-col"
              >
              <div className="apple-chrome px-4 py-2.5 border-b border-hairline flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="hidden sm:flex items-center gap-1.5 shrink-0" aria-hidden="true">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]/85" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]/85" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#27C93F]/85" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-serif text-[15px] sm:text-[16px] font-medium text-ink truncate">
                      {activePaper.paperTitle}
                    </div>
                    <div className="font-mono text-[9.5px] text-muted truncate">
                      {activePaper.authors}
                      {activePaper.arxivId ? ` · arXiv:${activePaper.arxivId}` : ''} · Apple Preview
                      Reader
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg surface-elevated border border-hairline">
                    <button
                      type="button"
                      onClick={() => setPdfPage((p) => Math.max(1, p - 1))}
                      className="font-mono text-[11px] font-bold text-muted hover:text-ink px-1 cursor-pointer"
                    >
                      ‹
                    </button>
                    <span className="font-mono text-[10px] font-semibold text-ink tabular-nums">
                      PG {pdfPage} / {totalPages}
                    </span>
                    <input
                      type="range"
                      min={1}
                      max={totalPages}
                      value={pdfPage}
                      onChange={(e) => setPdfPage(Number(e.target.value))}
                      className="cad-slider w-16 sm:w-24"
                    />
                    <button
                      type="button"
                      onClick={() => setPdfPage((p) => Math.min(totalPages, p + 1))}
                      className="font-mono text-[11px] font-bold text-muted hover:text-ink px-1 cursor-pointer"
                    >
                      ›
                    </button>
                  </div>

                  <div className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-lg surface-elevated border border-hairline font-mono text-[10px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setPdfZoom((z) => Math.max(70, z - 10))}
                      className="px-1.5 text-muted hover:text-ink cursor-pointer"
                    >
                      −
                    </button>
                    <span className="text-ink tabular-nums">{pdfZoom}%</span>
                    <button
                      type="button"
                      onClick={() => setPdfZoom((z) => Math.min(140, z + 10))}
                      className="px-1.5 text-muted hover:text-ink cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setReaderStructuredMode((m) => !m)}
                    className="h-7 px-2.5 rounded-lg surface-elevated hover-surface border border-hairline font-mono text-[10px] font-semibold text-ink cursor-pointer"
                  >
                    {showStructured ? 'PDF Frame' : 'Structured Notes'}
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadNotes}
                    className="h-7 px-2.5 rounded-lg surface-elevated hover-surface border border-hairline font-mono text-[10px] font-semibold text-ink hover:text-vermilion cursor-pointer"
                  >
                    ⬇ Download Notes
                  </button>

                  <a
                    href={pdfHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-7 px-2.5 rounded-lg bg-vermilion hover:opacity-95 text-white font-mono text-[10px] font-semibold inline-flex items-center gap-1"
                  >
                    <span>OPEN PDF ↗</span>
                  </a>
                </div>
              </div>

              <div className="relative w-full h-[calc(100vh-225px)] min-h-[580px] surface-canvas overflow-hidden">
                {!showStructured ? (
                  <div className="w-full h-full flex flex-col p-2.5 sm:p-4 overflow-hidden gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-lg surface-elevated border border-hairline text-[11px] shrink-0">
                      <span className="font-mono text-[10px] text-muted">
                        Embedded PDF preview · if your browser blocks external PDFs, switch to Structured Notes.
                      </span>
                      <button
                        type="button"
                        onClick={() => setReaderStructuredMode(true)}
                        className="font-mono text-[10px] font-bold text-vermilion hover:underline cursor-pointer"
                      >
                        Open Structured Notes →
                      </button>
                    </div>
                    <div
                      className="w-full flex-1 min-h-0 transition-transform duration-150 origin-top"
                      style={{ transform: `scale(${pdfZoom / 100})` }}
                    >
                      <iframe
                        key={`${pdfHref}-${pdfPage}`}
                        title="Research Paper PDF Viewer"
                        data-lenis-prevent
                        className="w-full h-full min-h-[520px] rounded-xl border border-hairline surface-elevated"
                        src={`${pdfHref}#page=${pdfPage}&view=FitH`}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="w-full h-full overflow-y-auto thin-scroll p-4 sm:p-8">
                    <div
                      className="max-w-5xl mx-auto surface-elevated border border-hairline rounded-2xl p-6 sm:p-8 space-y-6 card-shadow transition-all duration-150"
                      style={{ fontSize: `${pdfZoom}%` }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-hairline">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-vermilion">
                          FULL PAPER NOTES · PAGE {pdfPage} OF {totalPages} ·{' '}
                          {
                            ['PROBLEM', 'CORE BREAKTHROUGH', 'KEY RESULTS', 'LIMITATIONS'][
                              Math.min(3, Math.floor(((pdfPage - 1) / Math.max(1, totalPages)) * 4))
                            ]
                          }
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] text-muted">
                            {activePaper.arxivId
                              ? `arXiv:${activePaper.arxivId}`
                              : activePaper.authors}
                          </span>
                          <button
                            type="button"
                            onClick={handleDownloadNotes}
                            className="h-7 px-2.5 rounded-md bg-vermilion text-white font-mono text-[10px] font-semibold cursor-pointer hover:opacity-95"
                          >
                            ⬇ Download .md
                          </button>
                        </div>
                      </div>
                      <h3 className="font-serif text-2xl sm:text-3xl font-medium text-ink leading-snug">
                        {activePaper.paperTitle}
                      </h3>
                      <p className="text-[14px] text-ink-2 leading-relaxed">
                        {activePaper.summary || activePaper.coreInsight} Core architectural insight:{' '}
                        {activePaper.coreInsight}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                        {[
                          { k: 'Problem', v: activePaper.mindmap.problem, nodeIdx: 0 },
                          {
                            k: 'Core Breakthrough',
                            v: activePaper.mindmap.breakthrough || activePaper.coreInsight,
                            nodeIdx: 1,
                          },
                          { k: 'Key Results', v: activePaper.mindmap.results, nodeIdx: 2 },
                          { k: 'Limitations', v: activePaper.mindmap.limitations, nodeIdx: 3 },
                        ]
                          .filter((x) => x.v)
                          .map((item, cIdx) => {
                            const targetNode =
                              activePaper.nodes[item.nodeIdx] || activePaper.nodes[0];
                            const pageChapterIdx = Math.min(
                              3,
                              Math.floor(((pdfPage - 1) / Math.max(1, totalPages)) * 4)
                            );
                            const isHl =
                              highlightedPdfSection === item.k ||
                              (!highlightedPdfSection && cIdx === pageChapterIdx);
                            return (
                              <button
                                key={item.k}
                                type="button"
                                onClick={() => {
                                  if (!targetNode) return;
                                  setHighlightedPdfSection(item.k);
                                  setSelectedNodeId(targetNode.id);
                                  anatomyRef.current?.scrollIntoView({
                                    behavior: 'smooth',
                                    block: 'start',
                                  });
                                  showToast(`Synced to 3D Block: ${targetNode.label}`);
                                  if (audioGuideOn) {
                                    speakNarration(`${targetNode.label}. ${targetNode.summary}`);
                                  }
                                }}
                                className={`text-left p-3.5 rounded-xl surface-panel border transition cursor-pointer group ${
                                  isHl
                                    ? 'border-vermilion ring-2 ring-[#E42B1A]/25'
                                    : 'border-hairline hover:border-vermilion'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2 mb-1">
                                  <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-vermilion">
                                    {item.k}
                                  </span>
                                  {targetNode && (
                                    <span className="font-mono text-[9px] text-muted group-hover:text-vermilion transition">
                                      3D: {targetNode.label} →
                                    </span>
                                  )}
                                </div>
                                <div className="text-[12.5px] text-ink-2 leading-relaxed">
                                  {item.v}
                                </div>
                              </button>
                            );
                          })}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="font-mono text-[9.5px] uppercase tracking-wider text-muted mr-1">
                          Jump to 3D Block:
                        </span>
                        {activePaper.nodes.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setSelectedNodeId(n.id);
                              anatomyRef.current?.scrollIntoView({
                                behavior: 'smooth',
                                block: 'start',
                              });
                              showToast(`Focused 3D: ${n.label}`);
                            }}
                            className="h-6 px-2 rounded-md surface-panel hover-surface border border-hairline font-mono text-[9.5px] font-semibold text-ink hover:border-vermilion hover:text-vermilion transition cursor-pointer"
                          >
                            {n.label} ({n.paperRef})
                          </button>
                        ))}
                      </div>

                      {/* Full Architecture & Module-by-Module Notes */}
                      <div className="pt-4 border-t border-hairline space-y-3">
                        <div className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-vermilion">
                          ARCHITECTURAL MODULES &amp; FORMULAS ({activePaper.nodes.length})
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {activePaper.nodes.map((n, i) => (
                            <div
                              key={n.id}
                              className="p-3.5 rounded-xl surface-panel border border-hairline space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-[10.5px] font-bold text-ink">
                                  {i + 1}. {n.label}
                                </span>
                                <span className="font-mono text-[9.5px] text-vermilion">
                                  {n.paperRef}
                                </span>
                              </div>
                              <p className="text-[12.5px] text-ink-2 leading-relaxed">{n.summary}</p>
                              <p className="text-[11.5px] text-muted italic leading-snug">
                                Analogy: {n.analogy}
                              </p>
                              <div className="pt-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] border-t border-hairline">
                                <span className="text-ink">{n.formula}</span>
                                <span className="text-muted">{n.tensors}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Step-by-Step Execution Walkthrough */}
                      <div className="pt-4 border-t border-hairline space-y-2.5">
                        <div className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-vermilion">
                          STEP-BY-STEP EXECUTION WALKTHROUGH
                        </div>
                        <div className="space-y-2">
                          {activePaper.steps.map((st, idx) => (
                            <div
                              key={st.label}
                              className="p-3 rounded-xl surface-panel border border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                            >
                              <div>
                                <div className="font-mono text-[10.5px] font-bold text-ink">
                                  {idx + 1}. {st.label}
                                </div>
                                <div className="text-[12.5px] text-ink-2">{st.plainEnglish}</div>
                              </div>
                              <code className="font-mono text-[10px] px-2.5 py-1 rounded surface-elevated border border-hairline text-vermilion shrink-0">
                                {st.liveTrace}
                              </code>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Core Equation & Reference Implementation */}
                      <div className="pt-4 border-t border-hairline space-y-2.5">
                        <div className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-vermilion">
                          CORE FORMULATION &amp; REFERENCE CODE ({sandboxConfig.codeFile})
                        </div>
                        <div className="p-3 rounded-xl bg-[#0D0D10] text-[#F4EFE6] font-mono text-[11px] leading-relaxed overflow-x-auto">
                          <div className="text-[#E42B1A] font-bold mb-1.5">
                            {sandboxConfig.equation}
                          </div>
                          <pre className="m-0 whitespace-pre text-[#D6D3CD]">
                            {sandboxConfig.codeLines.join('\n')}
                          </pre>
                        </div>
                      </div>

                      {/* Failure Mode Analysis */}
                      <div className="p-3.5 rounded-xl border border-[#E42B1A]/35 bg-[#E42B1A]/5 space-y-1">
                        <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-vermilion">
                          ⚠ FAILURE MODE: {activePaper.breakIt.title}
                        </div>
                        <p className="text-[12.5px] text-ink-2 leading-relaxed">
                          {activePaper.breakIt.reason}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-hairline flex flex-wrap items-center justify-between gap-3">
                        <span className="font-mono text-[10px] text-muted">
                          Interact with the 3D CAD Anatomy, Mindmap &amp; Flowchart below ↓
                        </span>
                        <a
                          href={pdfHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-[10.5px] font-bold text-vermilion hover:underline"
                        >
                          Read Full PDF on arXiv ↗
                        </a>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="px-4 py-2.5 border-t border-hairline surface-elevated flex items-center justify-between gap-2 text-[12px]">
                <span className="text-muted">Ready to see how the mechanism works visually?</span>
                <a
                  href="#anatomySection"
                  className="font-mono text-[10.5px] font-bold text-vermilion hover:underline"
                >
                  3D Anatomy, Mindmap &amp; Flowchart ↓
                </a>
              </div>
              </div>
            </section>

            {/* 3B. 3D ISOMETRIC CAD ANATOMY STAGE */}
            <section
              id="anatomySection"
              ref={anatomyRef}
              className="min-h-[calc(100vh-116px)] flex flex-col py-3 sm:py-4 border-b border-hairline scroll-mt-[116px] space-y-3"
            >
              <div className="flex items-end justify-between gap-2">
                <div>
                  <div className="font-mono text-[9.5px] font-bold tracking-[0.16em] uppercase text-vermilion">
                    INTERACTIVE MODULE 01 · 3D ISOMETRIC CAD ANATOMY
                  </div>
                  <h2 className="font-serif text-2xl sm:text-[28px] font-medium text-ink leading-tight">
                    3D Architectural Anatomy
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleExportPng}
                  className="h-8 px-3 rounded-lg surface-panel hover-surface border border-hairline font-mono text-[10px] font-semibold text-ink cursor-pointer"
                >
                  Export Snapshot (PNG)
                </button>
              </div>

              <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                {/* Left 65%: 3D CAD Canvas */}
                <div className="lg:col-span-8 surface-panel border border-hairline rounded-xl overflow-hidden flex flex-col">
                  <div className="px-3.5 py-2.5 border-b border-hairline surface-elevated flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setIsPlayingStory((v) => !v)}
                        className="h-7 px-2.5 rounded-md bg-vermilion hover:opacity-95 text-white font-mono text-[10px] font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>{isPlayingStory ? '❚❚' : '▶'}</span>
                        <span>{isPlayingStory ? 'Pause' : 'Play Story'}</span>
                      </button>
                      <div className="flex flex-wrap items-center gap-1">
                        {activePaper.steps.map((st, idx) => (
                          <button
                            key={st.label}
                            type="button"
                            onClick={() => {
                              setActiveStepIdx(idx);
                              setSelectedNodeId(null);
                              setIsPlayingStory(false);
                            }}
                            className={`h-7 px-2.5 rounded-md font-mono text-[10px] font-semibold border transition cursor-pointer ${
                              idx === activeStepIdx
                                ? 'surface-canvas border-vermilion text-vermilion'
                                : 'surface-panel border-hairline text-muted hover:text-ink'
                            }`}
                          >
                            {st.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-muted">
                        {activePaper.slider.label}
                      </label>
                      <input
                        type="range"
                        min={activePaper.slider.min}
                        max={activePaper.slider.max}
                        value={sliderVal}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setSliderVal(v);
                          if (
                            sandboxConfig.paramA.min === activePaper.slider.min &&
                            sandboxConfig.paramA.max === activePaper.slider.max
                          ) {
                            setSandboxParamA(v);
                          }
                        }}
                        className="cad-slider w-24 sm:w-28"
                      />
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded surface-canvas border border-hairline text-ink tabular-nums">
                        {sliderVal}
                      </span>
                    </div>
                  </div>

                  <div className="relative flex-1 min-h-[460px] sm:min-h-[calc(100vh-270px)] blueprint-grid overflow-hidden">
                    <canvas
                      ref={cadCanvasRef}
                      className="w-full h-full block cursor-grab active:cursor-grabbing"
                    />

                    <div className="pointer-events-none absolute top-3 left-3.5 font-mono text-[10px] font-semibold tracking-[0.12em] uppercase text-muted">
                      FIG 01 · {activePaper.archetype.toUpperCase()} CAD ANATOMY
                    </div>

                    <div className="pointer-events-none absolute top-3 right-3.5 px-2.5 py-1 rounded-md surface-elevated border border-hairline font-mono text-[10px] font-bold text-vermilion">
                      {computeLiveMetric(activePaper, sliderVal, breakItMode)}
                    </div>

                    {breakItMode && (
                      <div className="pointer-events-none absolute top-11 left-1/2 -translate-x-1/2 px-3 py-1 rounded-md bg-vermilion text-white font-mono text-[10px] font-bold uppercase tracking-wider shadow-lg">
                        ⚠ FAILURE SIMULATION ACTIVE
                      </div>
                    )}

                    <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between gap-2 pointer-events-none">
                      <div className="px-2.5 py-1 rounded-md surface-elevated border border-hairline font-mono text-[9px] uppercase tracking-[0.11em] text-muted">
                        DRAG TO ORBIT · CLICK BLOCK TO INSPECT · HOVER FOR AUDIO
                      </div>
                      <div className="flex items-center gap-1 pointer-events-auto">
                        <button
                          type="button"
                          onClick={() => {
                            camRef.current.zoom = Math.min(1.6, camRef.current.zoom + 0.12);
                          }}
                          className="w-7 h-7 rounded-md surface-elevated hover-surface border border-hairline font-mono text-[12px] font-bold text-ink cursor-pointer"
                        >
                          +
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            camRef.current.zoom = Math.max(0.65, camRef.current.zoom - 0.12);
                          }}
                          className="w-7 h-7 rounded-md surface-elevated hover-surface border border-hairline font-mono text-[12px] font-bold text-ink cursor-pointer"
                        >
                          −
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            camRef.current = { yaw: 0.68, pitch: 0.56, zoom: 1.0 };
                          }}
                          className="h-7 px-2 rounded-md surface-elevated hover-surface border border-hairline font-mono text-[9.5px] font-semibold text-muted hover:text-ink cursor-pointer"
                        >
                          RESET
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right 35%: Live Editorial Inspector */}
                <aside className="lg:col-span-4 surface-panel border border-hairline rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="surface-canvas border border-hairline rounded-lg p-0.5 inline-flex items-center">
                        <button
                          type="button"
                          onClick={() => setDepthMode('intuition')}
                          className={`px-2.5 py-1 rounded-md font-mono text-[9.5px] font-bold cursor-pointer ${
                            depthMode === 'intuition'
                              ? 'bg-vermilion text-white'
                              : 'text-muted hover:text-ink'
                          }`}
                        >
                          INTUITION
                        </button>
                        <button
                          type="button"
                          onClick={() => setDepthMode('technical')}
                          className={`px-2.5 py-1 rounded-md font-mono text-[9.5px] font-bold cursor-pointer ${
                            depthMode === 'technical'
                              ? 'bg-vermilion text-white'
                              : 'text-muted hover:text-ink'
                          }`}
                        >
                          TECHNICAL
                        </button>
                      </div>
                      <span className="font-mono text-[9.5px] font-semibold px-2 py-0.5 rounded surface-elevated border border-hairline text-muted">
                        {primaryNode?.paperRef || 'Sec 2.1'}
                      </span>
                    </div>

                    <div>
                      <div className="font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] text-vermilion">
                        {selNode
                          ? `INSPECTING 3D BLOCK · ${selNode.shape.toUpperCase()}`
                          : `WALKTHROUGH · STEP ${activeStepIdx + 1} OF ${activePaper.steps.length}`}
                      </div>
                      <h3 className="font-serif text-xl sm:text-2xl font-medium text-ink leading-snug mt-0.5">
                        {selNode ? selNode.label : currentStep.label}
                      </h3>
                    </div>

                    {breakItMode && activePaper.breakIt && (
                      <div className="rounded-lg p-3 border-2 border-vermilion bg-[#E42B1A]/10 space-y-1">
                        <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-vermilion">
                          ⚠ {activePaper.breakIt.title}
                        </div>
                        <p className="text-[12px] text-ink leading-relaxed">
                          {activePaper.breakIt.reason}
                        </p>
                      </div>
                    )}

                    <div className="space-y-2">
                      <p className="text-[13px] text-ink-2 leading-relaxed">
                        {depthMode === 'intuition'
                          ? selNode
                            ? `${selNode.summary} ${selNode.analogy ? `(${selNode.analogy})` : ''}`
                            : currentStep.plainEnglish
                          : selNode
                            ? selNode.summary
                            : currentStep.plainEnglish}
                      </p>
                      {depthMode === 'technical' && (
                        <div className="rounded-lg p-2.5 surface-elevated border border-hairline font-mono text-[11px] text-ink space-y-1">
                          <div className="font-semibold text-vermilion">
                            {primaryNode?.formula || 'y = f(x)'}
                          </div>
                          <div className="text-muted text-[10.5px]">
                            {primaryNode?.tensors || '[B, T, D]'}
                          </div>
                        </div>
                      )}
                    </div>

                    <div
                      className="rounded-lg overflow-hidden border border-hairline"
                      style={{ background: 'var(--trace-bg)', color: 'var(--trace-ink)' }}
                    >
                      <div className="px-3 py-1.5 border-b border-white/10 flex items-center justify-between">
                        <span className="font-mono text-[9px] font-semibold tracking-[0.14em] uppercase text-white/60">
                          LIVE EXAMPLE TRACE
                        </span>
                        <span className="font-mono text-[9px] text-vermilion font-bold">
                          ● LIVE
                        </span>
                      </div>
                      <pre className="p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-words m-0 text-[#F4EFE6]">
                        {breakItMode
                          ? `[FAULT INJECTED] ${activePaper.breakIt.title}\nPipeline disrupted.`
                          : currentStep.liveTrace}
                      </pre>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-hairline flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        speakNarration(
                          `${selNode ? selNode.label : currentStep.label}. ${
                            selNode ? selNode.summary : currentStep.plainEnglish
                          }`
                        )
                      }
                      className="h-8 px-3 rounded-lg surface-elevated hover-surface border border-hairline font-mono text-[10px] font-semibold text-ink hover:text-vermilion cursor-pointer"
                    >
                      🔊 Explain This
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const idx = activePaper.nodes.findIndex(
                          (n) => n.id === (selNode?.id || selectedNodeId)
                        );
                        const secNames = [
                          'Problem',
                          'Core Breakthrough',
                          'Key Results',
                          'Limitations',
                        ];
                        setHighlightedPdfSection(secNames[Math.max(0, idx) % secNames.length]);
                        setReaderStructuredMode(true);
                        document
                          .getElementById('applePdfViewer')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        showToast(`Located ${selNode?.label || 'block'} in PDF Notes`);
                      }}
                      className="h-8 px-3 rounded-lg surface-elevated hover-surface border border-hairline font-mono text-[10px] font-semibold text-ink hover:text-vermilion cursor-pointer"
                    >
                      ↗ Locate in PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(JSON.stringify(activePaper, null, 2));
                        showToast('Copied Paper Anatomy JSON');
                      }}
                      className="h-8 px-3 rounded-lg surface-elevated hover-surface border border-hairline font-mono text-[10px] font-semibold text-muted hover:text-ink cursor-pointer"
                    >
                      {'{ }'} Copy JSON
                    </button>
                  </div>
                </aside>
              </div>
            </section>

            {/* 3C. IMMERSIVE INTERACTIVE RADIAL MINDMAP */}
            <section
              id="mindmapSection"
              className="min-h-[calc(100vh-116px)] flex flex-col py-3 sm:py-4 border-b border-hairline scroll-mt-[116px]"
            >
              <div className="flex-1 surface-panel border border-hairline rounded-xl overflow-hidden flex flex-col">
              <div className="px-4 py-3 border-b border-hairline surface-elevated flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-mono text-[9.5px] font-bold tracking-[0.16em] uppercase text-vermilion">
                    INTERACTIVE MODULE 02 · RADIAL CONCEPT GRAPH
                  </div>
                  <h2 className="font-serif text-xl sm:text-2xl font-medium text-ink leading-tight">
                    Immersive Paper Mindmap
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    value={mmFilter}
                    onChange={(e) => setMmFilter(e.target.value)}
                    aria-label="Filter Mindmap Branch"
                    className="h-7 px-2 rounded-md surface-panel border border-hairline font-mono text-[10px] font-semibold text-ink cursor-pointer"
                  >
                    <option value="all">Branch: All (5)</option>
                    <option value="problem">Problem</option>
                    <option value="breakthrough">Core Breakthrough</option>
                    <option value="modules">Key Modules (3D)</option>
                    <option value="results">Key Results</option>
                    <option value="limitations">Limitations</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setMmCollapsed(new Set())}
                    className="h-7 px-2 rounded-md surface-panel hover-surface border border-hairline font-mono text-[10px] font-semibold text-ink cursor-pointer"
                  >
                    Expand All
                  </button>
                  <button
                    type="button"
                    onClick={() => setMmCollapsed(new Set(BRANCH_META.map((b) => b.key)))}
                    className="h-7 px-2 rounded-md surface-panel hover-surface border border-hairline font-mono text-[10px] font-semibold text-ink cursor-pointer"
                  >
                    Collapse
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      buildMindmapForPaper(activePaper);
                      fitMindmapView();
                    }}
                    className="h-7 px-2 rounded-md surface-panel hover-surface border border-hairline font-mono text-[10px] font-semibold text-ink cursor-pointer"
                  >
                    Auto-Layout
                  </button>
                  <button
                    type="button"
                    onClick={() => setMmZoom((z) => Math.min(1.5, z + 0.12))}
                    className="w-7 h-7 rounded-md surface-panel hover-surface border border-hairline font-mono text-[12px] font-bold text-ink cursor-pointer"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => setMmZoom((z) => Math.max(0.45, z - 0.12))}
                    className="w-7 h-7 rounded-md surface-panel hover-surface border border-hairline font-mono text-[12px] font-bold text-ink cursor-pointer"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    onClick={fitMindmapView}
                    className="h-7 px-2 rounded-md surface-panel hover-surface border border-hairline font-mono text-[10px] font-semibold text-muted hover:text-ink cursor-pointer"
                  >
                    FIT
                  </button>
                  <span className="font-mono text-[9.5px] font-semibold px-2 py-0.5 rounded bg-[#E42B1A]/10 text-vermilion border border-[#E42B1A]/25">
                    {visibleMmNodes.length} NODES · {Math.round(mmZoom * 100)}%
                  </span>
                </div>
              </div>

              <div
                ref={mmViewportRef}
                onMouseDown={(e) => {
                  if ((e.target as HTMLElement).closest('[data-mm-drawer]')) return;
                  if ((e.target as HTMLElement).closest('[data-mm-node]')) return;
                  const sx = e.clientX;
                  const sy = e.clientY;
                  const ox = mmPan.x;
                  const oy = mmPan.y;
                  setMmPanning(true);
                  const onMove = (ev: MouseEvent) =>
                    setMmPan({ x: ox + (ev.clientX - sx), y: oy + (ev.clientY - sy) });
                  const onUp = () => {
                    setMmPanning(false);
                    window.removeEventListener('mousemove', onMove);
                    window.removeEventListener('mouseup', onUp);
                  };
                  window.addEventListener('mousemove', onMove);
                  window.addEventListener('mouseup', onUp);
                }}
                onWheel={(e) => {
                  if (e.ctrlKey || e.metaKey) {
                    e.preventDefault();
                    setMmZoom((z) => Math.max(0.45, Math.min(1.5, z - e.deltaY * 0.001)));
                  }
                }}
                className={`graph-stage relative flex-1 w-full min-h-[500px] overflow-hidden ${
                  mmPanning ? 'panning' : ''
                }`}
              >
                <div
                  className="absolute inset-0 origin-top-left"
                  style={{ transform: `translate(${mmPan.x}px, ${mmPan.y}px) scale(${mmZoom})` }}
                >
                  <svg className="absolute inset-0 w-[2200px] h-[1400px] pointer-events-none overflow-visible">
                    {mmEdges.map((edge, idx) => {
                      const a = mmNodeById.get(edge.from);
                      const b = mmNodeById.get(edge.to);
                      if (!a || !b) return null;
                      const visSet = new Set(visibleMmNodes.map((n) => n.id));
                      if (!visSet.has(a.id) || !visSet.has(b.id)) return null;
                      const dx = (b.x - a.x) * 0.5;
                      const d = `M ${a.x} ${a.y} C ${a.x + dx} ${a.y}, ${b.x - dx} ${b.y}, ${b.x} ${b.y}`;
                      const active =
                        mmSelectedId === edge.to ||
                        mmSelectedId === edge.from ||
                        (edge.linkedNodeId && selectedNodeId === edge.linkedNodeId);
                      return (
                        <g key={idx}>
                          <path
                            d={d}
                            fill="none"
                            stroke={active ? '#E42B1A' : edge.color}
                            strokeOpacity={active ? 0.95 : 0.45}
                            strokeWidth={active ? 2.8 : 1.8}
                            className={active ? 'svg-edge-active' : undefined}
                          />
                          {active && (
                            <circle r="4" fill="#E42B1A">
                              <animateMotion dur="1.4s" repeatCount="indefinite" path={d} />
                            </circle>
                          )}
                        </g>
                      );
                    })}
                  </svg>

                  <div className="absolute inset-0 w-[2200px] h-[1400px]">
                    {visibleMmNodes.map((n) => {
                      const isSel =
                        mmSelectedId === n.id ||
                        (n.linkedNodeId && selectedNodeId === n.linkedNodeId);
                      const isCol = n.kind === 'branch' && mmCollapsed.has(n.branch);

                      const handleNodeDown = (e: React.MouseEvent) => {
                        e.stopPropagation();
                        const sx = e.clientX;
                        const sy = e.clientY;
                        const ox = n.x;
                        const oy = n.y;
                        let moved = false;
                        const onMove = (ev: MouseEvent) => {
                          const dx = (ev.clientX - sx) / mmZoom;
                          const dy = (ev.clientY - sy) / mmZoom;
                          if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
                          setMmNodes((prev) =>
                            prev.map((item) =>
                              item.id === n.id ? { ...item, x: ox + dx, y: oy + dy } : item
                            )
                          );
                        };
                        const onUp = () => {
                          window.removeEventListener('mousemove', onMove);
                          window.removeEventListener('mouseup', onUp);
                          if (!moved) {
                            setMmSelectedId(n.id);
                            if (n.linkedNodeId) {
                              setSelectedNodeId(n.linkedNodeId);
                              const fcIdx = fcNodes.findIndex(
                                (fn) => fn.linkedNodeId === n.linkedNodeId
                              );
                              if (fcIdx >= 0) setFcActiveIdx(fcIdx);
                            }
                          }
                        };
                        window.addEventListener('mousemove', onMove);
                        window.addEventListener('mouseup', onUp);
                      };

                      if (n.kind === 'root') {
                        return (
                          <div
                            key={n.id}
                            data-mm-node
                            onMouseDown={handleNodeDown}
                            className="absolute -translate-x-1/2 -translate-y-1/2 px-5 py-3 rounded-2xl surface-elevated border-2 border-vermilion shadow-lg cursor-pointer text-center min-w-[185px]"
                            style={{ left: n.x, top: n.y }}
                          >
                            <div className="font-mono text-[9px] font-bold tracking-[0.16em] uppercase text-vermilion">
                              {n.subtitle}
                            </div>
                            <div className="font-serif text-[18px] font-semibold text-ink mt-0.5">
                              {n.label}
                            </div>
                          </div>
                        );
                      }

                      if (n.kind === 'branch') {
                        return (
                          <div
                            key={n.id}
                            data-mm-node
                            onMouseDown={handleNodeDown}
                            onMouseEnter={() => scheduleHoverAudio(`${n.label}. ${n.detail}`)}
                            onMouseLeave={cancelHoverAudio}
                            className={`absolute -translate-x-1/2 -translate-y-1/2 px-3.5 py-2 rounded-xl surface-elevated shadow-md cursor-pointer min-w-[160px] border-2 ${
                              isSel ? 'ring-2 ring-[#E42B1A]' : ''
                            }`}
                            style={{
                              left: n.x,
                              top: n.y,
                              borderColor: isSel ? '#E42B1A' : n.color,
                            }}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className="font-mono text-[10px] font-bold uppercase tracking-wider"
                                style={{ color: n.color }}
                              >
                                {n.label}
                              </span>
                              <button
                                type="button"
                                onMouseDown={(e) => e.stopPropagation()}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setMmCollapsed((prev) => {
                                    const next = new Set(prev);
                                    if (next.has(n.branch)) next.delete(n.branch);
                                    else next.add(n.branch);
                                    return next;
                                  });
                                }}
                                className="w-5 h-5 rounded surface-panel border border-hairline font-mono text-[11px] font-bold text-ink flex items-center justify-center cursor-pointer"
                              >
                                {isCol ? '+' : '−'}
                              </button>
                            </div>
                            <div className="font-mono text-[9px] text-muted mt-0.5">
                              {n.subtitle}
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={n.id}
                          data-mm-node
                          onMouseDown={handleNodeDown}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 px-3 py-2 rounded-lg surface-panel shadow-sm cursor-pointer max-w-[205px] border ${
                            isSel ? 'border-vermilion ring-2 ring-[#E42B1A]/40' : 'border-hairline'
                          }`}
                          style={{
                            left: n.x,
                            top: n.y,
                            borderLeft: `3px solid ${isSel ? '#E42B1A' : n.color}`,
                          }}
                        >
                          <div className="text-[11.5px] font-semibold text-ink leading-snug">
                            {n.label}
                          </div>
                          {n.linkedNodeId && (
                            <div className="font-mono text-[9px] text-vermilion font-bold mt-0.5">
                              SYNCED 3D BLOCK ↗
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="pointer-events-none absolute bottom-3 left-3.5 z-20 px-2.5 py-1 rounded-md surface-elevated border border-hairline font-mono text-[9px] uppercase tracking-[0.11em] text-muted">
                  DRAG CANVAS TO PAN · DRAG ANY NODE · CLICK NODE TO INSPECT
                </div>

                {mmDrawerNode && (
                  <div
                    data-mm-drawer
                    className="absolute top-3.5 right-3.5 z-30 w-[300px] sm:w-[330px] max-w-[calc(100%-28px)] glass-drawer border border-hairline rounded-xl p-4 shadow-xl space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] px-2 py-0.5 rounded bg-[#E42B1A]/15 text-vermilion">
                        {mmDrawerNode.kind === 'root'
                          ? 'PAPER CORE'
                          : mmDrawerNode.subtitle.toUpperCase()}
                      </span>
                      <button
                        type="button"
                        onClick={() => setMmSelectedId(null)}
                        className="w-6 h-6 rounded surface-elevated hover-surface border border-hairline text-[11px] text-muted hover:text-ink cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                    <h3 className="font-serif text-[18px] font-medium text-ink leading-snug">
                      {mmDrawerNode.label}
                    </h3>
                    <p className="text-[12.5px] text-ink-2 leading-relaxed">
                      {mmDrawerNode.detail}
                    </p>
                    {mmDrawerNode.tech && (
                      <div className="rounded-md p-2 surface-canvas border border-hairline font-mono text-[10.5px] text-ink">
                        {mmDrawerNode.tech}
                      </div>
                    )}
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          speakNarration(`${mmDrawerNode.label}. ${mmDrawerNode.detail}`)
                        }
                        className="flex-1 h-8 rounded-lg surface-elevated hover-surface border border-hairline font-mono text-[10px] font-semibold text-ink hover:text-vermilion cursor-pointer"
                      >
                        🔊 Narrate
                      </button>
                      {mmDrawerNode.linkedNodeId && (
                        <button
                          type="button"
                          onClick={() =>
                            anatomyRef.current?.scrollIntoView({ behavior: 'smooth' })
                          }
                          className="flex-1 h-8 rounded-lg bg-vermilion hover:opacity-95 text-white font-mono text-[10px] font-semibold cursor-pointer"
                        >
                          ↑ Sync 3D Block
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
              </div>
            </section>

            {/* 3D. INTERACTIVE ANIMATED EXECUTION FLOWCHART */}
            <section
              id="flowchartSection"
              className="min-h-[calc(100vh-116px)] flex flex-col py-3 sm:py-4 border-b border-hairline scroll-mt-[116px]"
            >
              <div className="flex-1 surface-panel border border-hairline rounded-xl overflow-hidden flex flex-col">
              <div className="px-4 py-3 border-b border-hairline surface-elevated flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-mono text-[9.5px] font-bold tracking-[0.16em] uppercase text-vermilion">
                    INTERACTIVE MODULE 03 · ANIMATED EXECUTION FLOWCHART
                  </div>
                  <h2 className="font-serif text-xl sm:text-2xl font-medium text-ink leading-tight">
                    Live Data &amp; Decision Pipeline
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFcIsRunning((r) => !r)}
                    className="h-7 px-3 rounded-md bg-vermilion hover:opacity-95 text-white font-mono text-[10px] font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>{fcIsRunning ? '❚❚' : '▶'}</span>
                    <span>{fcIsRunning ? 'Pause Sim' : 'Run Simulation'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFcIsRunning(false);
                      setFcActiveIdx((i) => (i - 1 + fcNodes.length) % fcNodes.length);
                    }}
                    className="h-7 px-2 rounded-md surface-panel hover-surface border border-hairline font-mono text-[10px] font-semibold text-ink cursor-pointer"
                  >
                    ◀ Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFcIsRunning(false);
                      setFcActiveIdx((i) => (i + 1) % fcNodes.length);
                    }}
                    className="h-7 px-2 rounded-md surface-panel hover-surface border border-hairline font-mono text-[10px] font-semibold text-ink cursor-pointer"
                  >
                    Next ▶
                  </button>
                  <div className="surface-canvas border border-hairline rounded-md p-0.5 inline-flex items-center">
                    {[0.5, 1, 2].map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => setFcSpeed(sp)}
                        className={`px-1.5 py-0.5 rounded font-mono text-[9.5px] font-semibold cursor-pointer ${
                          fcSpeed === sp ? 'bg-vermilion text-white' : 'text-muted'
                        }`}
                      >
                        {sp}x
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setFcZoom((z) => Math.min(1.5, z + 0.12))}
                    className="w-7 h-7 rounded-md surface-panel hover-surface border border-hairline font-mono text-[12px] font-bold text-ink cursor-pointer"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => setFcZoom((z) => Math.max(0.5, z - 0.12))}
                    className="w-7 h-7 rounded-md surface-panel hover-surface border border-hairline font-mono text-[12px] font-bold text-ink cursor-pointer"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    onClick={() => fitFlowchartView()}
                    className="h-7 px-2 rounded-md surface-panel hover-surface border border-hairline font-mono text-[10px] font-semibold text-muted hover:text-ink cursor-pointer"
                  >
                    FIT
                  </button>
                </div>
              </div>

              <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
                <div
                  ref={fcViewportRef}
                  onMouseDown={(e) => {
                    if ((e.target as HTMLElement).closest('button')) return;
                    const sx = e.clientX;
                    const sy = e.clientY;
                    const ox = fcPan.x;
                    const oy = fcPan.y;
                    setFcPanning(true);
                    const onMove = (ev: MouseEvent) =>
                      setFcPan({ x: ox + (ev.clientX - sx), y: oy + (ev.clientY - sy) });
                    const onUp = () => {
                      setFcPanning(false);
                      window.removeEventListener('mousemove', onMove);
                      window.removeEventListener('mouseup', onUp);
                    };
                    window.addEventListener('mousemove', onMove);
                    window.addEventListener('mouseup', onUp);
                  }}
                  className={`lg:col-span-8 graph-stage relative flex-1 min-h-[460px] overflow-hidden border-b lg:border-b-0 lg:border-r border-hairline ${
                    fcPanning ? 'panning' : ''
                  }`}
                >
                  <div
                    className="absolute inset-0 origin-top-left"
                    style={{
                      transform: `translate(${fcPan.x}px, ${fcPan.y}px) scale(${fcZoom})`,
                    }}
                  >
                    <svg className="absolute inset-0 w-[1800px] h-[900px] pointer-events-none overflow-visible">
                      {fcEdges.map((e, idx) => {
                        const a = fcNodes.find((n) => n.id === e.from);
                        const b = fcNodes.find((n) => n.id === e.to);
                        if (!a || !b) return null;
                        const d =
                          e.type === 'feedback'
                            ? `M ${a.x} ${a.y + 42} C ${a.x} ${a.y + 125}, ${b.x} ${a.y + 125}, ${b.x} ${b.y + 38}`
                            : `M ${a.x + 76} ${a.y} L ${b.x - 76} ${b.y}`;
                        const edgeActive =
                          activeFcNode &&
                          (e.from === activeFcNode.id || e.to === activeFcNode.id || breakItMode);
                        const dur = `${(1.6 / fcSpeed).toFixed(2)}s`;
                        return (
                          <g key={idx}>
                            <path
                              d={d}
                              fill="none"
                              stroke={edgeActive ? '#E42B1A' : 'var(--border-strong)'}
                              strokeWidth={edgeActive ? 2.6 : 1.8}
                              className={edgeActive ? 'svg-edge-active' : undefined}
                            />
                            {edgeActive && fcIsRunning && (
                              <circle r="4.5" fill="#E42B1A">
                                <animateMotion
                                  dur={breakItMode ? '0.45s' : dur}
                                  repeatCount="indefinite"
                                  path={d}
                                />
                              </circle>
                            )}
                          </g>
                        );
                      })}
                    </svg>

                    <div className="absolute inset-0 w-[1800px] h-[900px]">
                      {fcNodes.map((n, idx) => {
                        const isCur = idx === curFcIdx;
                        const isFault = breakItMode && idx === fcGateIdx;
                        if (n.kind === 'decision') {
                          return (
                            <button
                              key={n.id}
                              type="button"
                              onMouseEnter={() => scheduleHoverAudio(`${n.label}. ${n.desc}`)}
                              onMouseLeave={cancelHoverAudio}
                              onClick={() => {
                                setFcActiveIdx(idx);
                                if (n.linkedNodeId) setSelectedNodeId(n.linkedNodeId);
                              }}
                              className="absolute -translate-x-1/2 -translate-y-1/2 w-[112px] h-[112px] flex items-center justify-center cursor-pointer"
                              style={{ left: n.x, top: n.y }}
                            >
                              <div
                                className={`w-[82px] h-[82px] rotate-45 rounded-lg border-2 ${
                                  isFault
                                    ? 'bg-vermilion border-vermilion broken-pulse'
                                    : isCur
                                      ? 'bg-[#E42B1A]/15 border-vermilion shadow-md'
                                      : 'surface-elevated border-hairline'
                                }`}
                              />
                              <span
                                className={`absolute font-mono text-[9.5px] font-bold text-center px-2 pointer-events-none ${
                                  isFault ? 'text-white' : 'text-ink'
                                }`}
                              >
                                {n.label}
                              </span>
                            </button>
                          );
                        }
                        return (
                          <button
                            key={n.id}
                            type="button"
                            onMouseEnter={() => scheduleHoverAudio(`${n.label}. ${n.desc}`)}
                            onMouseLeave={cancelHoverAudio}
                            onClick={() => {
                              setFcActiveIdx(idx);
                              if (n.linkedNodeId) setSelectedNodeId(n.linkedNodeId);
                            }}
                            className={`absolute -translate-x-1/2 -translate-y-1/2 w-[152px] px-3 py-2.5 rounded-xl text-left border-2 cursor-pointer ${
                              isFault
                                ? 'bg-vermilion text-white border-vermilion broken-pulse'
                                : isCur
                                  ? 'surface-elevated border-vermilion shadow-md ring-2 ring-[#E42B1A]/25'
                                  : 'surface-panel border-hairline'
                            }`}
                            style={{ left: n.x, top: n.y }}
                          >
                            <div
                              className={`font-mono text-[8.5px] font-bold uppercase tracking-wider ${
                                isFault ? 'text-white/80' : isCur ? 'text-vermilion' : 'text-muted'
                              }`}
                            >
                              {n.sub}
                            </div>
                            <div
                              className={`font-mono text-[10.5px] font-bold mt-0.5 truncate ${
                                isFault ? 'text-white' : 'text-ink'
                              }`}
                            >
                              {n.label}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {breakItMode && (
                    <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-md bg-vermilion text-white font-mono text-[10px] font-bold uppercase tracking-wider shadow-lg">
                      ⚠ PIPELINE JAMMED AT DECISION GATE
                    </div>
                  )}

                  <div className="pointer-events-none absolute bottom-3 left-3.5 z-20 px-2.5 py-1 rounded-md surface-elevated border border-hairline font-mono text-[9px] uppercase tracking-[0.11em] text-muted">
                    CLICK ANY NODE TO INSPECT · DRAG TO PAN
                  </div>
                </div>

                {/* Stage Inspector */}
                {activeFcNode && (
                  <div className="lg:col-span-4 p-4 sm:p-5 surface-elevated flex flex-col justify-between gap-3.5">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] px-2 py-0.5 rounded bg-[#E42B1A]/10 text-vermilion border border-[#E42B1A]/25">
                          {activeFcNode.kind === 'decision'
                            ? 'DECISION GATE'
                            : activeFcNode.kind === 'terminal'
                              ? 'TERMINAL OUTPUT'
                              : 'PROCESS NODE'}
                        </span>
                        <span className="font-mono text-[10px] font-semibold text-muted">
                          STAGE {curFcIdx + 1} / {fcNodes.length}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-serif text-[20px] font-medium text-ink leading-snug">
                          {activeFcNode.label}
                        </h3>
                        <p className="text-[12.5px] text-ink-2 leading-relaxed mt-1">
                          {activeFcNode.desc}
                        </p>
                      </div>

                      <div
                        className="rounded-lg overflow-hidden border border-hairline"
                        style={{ background: 'var(--trace-bg)', color: 'var(--trace-ink)' }}
                      >
                        <div className="px-3 py-1.5 border-b border-white/10 flex items-center justify-between">
                          <span className="font-mono text-[9px] font-semibold tracking-[0.14em] uppercase text-white/60">
                            LIVE TOKEN / TENSOR PAYLOAD
                          </span>
                          <span
                            className={`font-mono text-[9px] font-bold ${
                              breakItMode ? 'text-vermilion' : 'text-emerald-400'
                            }`}
                          >
                            {breakItMode
                              ? '● JAMMED / FAULT'
                              : fcIsRunning
                                ? '● STREAMING'
                                : '● PAUSED'}
                          </span>
                        </div>
                        <pre className="p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-words m-0 text-[#F4EFE6]">
                          {breakItMode
                            ? `[FAULT] Jammed at ${fcNodes[fcGateIdx]?.label}\nToggle "Break It" OFF to restore flow.`
                            : activeFcNode.payload}
                        </pre>
                      </div>

                      {breakItMode && activePaper.breakIt && (
                        <div className="rounded-lg p-3 border border-vermilion bg-[#E42B1A]/10 text-[12px] text-ink-2">
                          <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-vermilion mb-1">
                            ⚠ FAILURE DIAGNOSTIC
                          </div>
                          <div>
                            {activePaper.breakIt.title}: {activePaper.breakIt.reason}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-hairline flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          speakNarration(`${activeFcNode.label}. ${activeFcNode.desc}`)
                        }
                        className="h-8 px-3 rounded-lg surface-panel hover-surface border border-hairline font-mono text-[10px] font-semibold text-ink hover:text-vermilion cursor-pointer"
                      >
                        🔊 Narrate Stage
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (activeFcNode.linkedNodeId)
                            setSelectedNodeId(activeFcNode.linkedNodeId);
                          anatomyRef.current?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="h-8 px-3 rounded-lg bg-vermilion hover:opacity-95 text-white font-mono text-[10px] font-semibold cursor-pointer"
                      >
                        ↑ Sync in 3D Stage
                      </button>
                    </div>
                  </div>
                )}
              </div>
              </div>
            </section>

            {/* 3E. INTERACTIVE MATH SANDBOX & PAPER-TO-CODE LIVE BRIDGE */}
            <section
              id="mathCodeSection"
              className="min-h-[calc(100vh-116px)] flex flex-col py-3 sm:py-4 scroll-mt-[116px]"
            >
              <div className="flex-1 surface-panel border border-hairline rounded-xl overflow-hidden flex flex-col">
                <div className="px-4 py-3 border-b border-hairline surface-elevated flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-[9.5px] font-bold tracking-[0.16em] uppercase text-vermilion">
                      INTERACTIVE MODULE 04 · TOUCH THE MATH &amp; PYTORCH BRIDGE
                    </div>
                    <h2 className="font-serif text-xl sm:text-2xl font-medium text-ink leading-tight">
                      Live Equation Sandbox &amp; Code Bridge
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSandboxParamA(sandboxConfig.paramA.defaultValue);
                        setSandboxParamB(sandboxConfig.paramB.defaultValue);
                        showToast('Reset sandbox parameters');
                      }}
                      className="h-7 px-2.5 rounded-md surface-panel hover-surface border border-hairline font-mono text-[10px] font-semibold text-ink cursor-pointer"
                    >
                      ↺ Reset Params
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(sandboxConfig.codeLines.join('\n'));
                        showToast(`Copied ${sandboxConfig.codeFile}`);
                      }}
                      className="h-7 px-3 rounded-md bg-vermilion hover:opacity-95 text-white font-mono text-[10px] font-semibold cursor-pointer"
                    >
                      Copy PyTorch
                    </button>
                  </div>
                </div>

                <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-[500px]">
                  {/* Left: Interactive Math & Tensor Sandbox */}
                  <div className="lg:col-span-6 p-5 sm:p-6 border-b lg:border-b-0 lg:border-r border-hairline flex flex-col justify-between gap-5">
                    <div className="space-y-4">
                      <div className="p-4 rounded-xl bg-[#111111] text-[#FBF9F4] border border-hairline space-y-1.5">
                        <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#E42B1A] font-bold">
                          CORE FORMULATION
                        </div>
                        <div className="font-mono text-[12px] sm:text-[13px] leading-relaxed break-words">
                          {sandboxConfig.equation}
                        </div>
                        <p className="text-[11.5px] text-white/70 leading-relaxed pt-1">
                          {sandboxConfig.equationNote}
                        </p>
                      </div>

                      {/* Two live parameter sliders */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-3 rounded-xl surface-elevated border border-hairline space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-muted">
                              {sandboxConfig.paramA.label}
                            </span>
                            <span className="font-mono text-[11px] font-bold text-vermilion">
                              {sandboxParamA} {sandboxConfig.paramA.unit}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={sandboxConfig.paramA.min}
                            max={sandboxConfig.paramA.max}
                            step={sandboxConfig.paramA.step}
                            value={sandboxParamA}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              setSandboxParamA(v);
                              if (
                                sandboxConfig.paramA.min === activePaper.slider.min &&
                                sandboxConfig.paramA.max === activePaper.slider.max
                              ) {
                                setSliderVal(v);
                              }
                            }}
                            className="cad-slider w-full"
                          />
                          <p className="text-[10.5px] text-muted leading-snug">
                            {sandboxConfig.paramA.hint}
                          </p>
                        </div>

                        <div className="p-3 rounded-xl surface-elevated border border-hairline space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-muted">
                              {sandboxConfig.paramB.label}
                            </span>
                            <span className="font-mono text-[11px] font-bold text-vermilion">
                              {sandboxParamB} {sandboxConfig.paramB.unit}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={sandboxConfig.paramB.min}
                            max={sandboxConfig.paramB.max}
                            step={sandboxConfig.paramB.step}
                            value={sandboxParamB}
                            onChange={(e) => setSandboxParamB(Number(e.target.value))}
                            className="cad-slider w-full"
                          />
                          <p className="text-[10.5px] text-muted leading-snug">
                            {sandboxConfig.paramB.hint}
                          </p>
                        </div>
                      </div>

                      {/* Live Computed Tensor / Distribution Bars */}
                      <div className="p-4 rounded-xl surface-elevated border border-hairline space-y-2.5">
                        <div>
                          <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-ink">
                            {sandboxConfig.responseTitle}
                          </div>
                          <p className="text-[11px] text-muted mt-0.5">
                            {sandboxConfig.responseSubtitle}
                          </p>
                        </div>
                        <div className="space-y-2">
                          {sandboxMetrics.bars.map((bar) => (
                            <div key={bar.label} className="flex items-center gap-2.5">
                              <span className="w-20 font-mono text-[10px] text-ink-2 truncate shrink-0">
                                {bar.label}
                              </span>
                              <div className="flex-1 h-3 rounded-full surface-panel border border-hairline overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all duration-200 ${
                                    bar.accent ? 'bg-vermilion' : 'bg-[#64748B]/70'
                                  }`}
                                  style={{ width: `${bar.value}%` }}
                                />
                              </div>
                              <span className="w-16 text-right font-mono text-[10px] font-bold text-ink shrink-0">
                                {bar.display}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* 3 Live KPIs */}
                    <div className="grid grid-cols-3 gap-2.5">
                      {sandboxMetrics.kpis.map((kpi) => (
                        <div
                          key={kpi.label}
                          className="p-3 rounded-xl surface-elevated border border-hairline"
                        >
                          <div className="font-mono text-[8.5px] font-bold uppercase tracking-wider text-muted">
                            {kpi.label}
                          </div>
                          <div className="font-serif text-lg sm:text-xl font-medium text-ink mt-0.5">
                            {kpi.value}
                          </div>
                          <div className="font-mono text-[9px] text-ink-2 mt-0.5 truncate">
                            {kpi.note}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right: Paper-to-Code Live Bridge (PyTorch / Triton) */}
                  <div className="lg:col-span-6 p-5 sm:p-6 surface-elevated flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink">
                          {sandboxConfig.codeFile}
                        </div>
                        <span className="font-mono text-[9.5px] px-2 py-0.5 rounded surface-panel border border-hairline text-vermilion font-bold">
                          {sandboxConfig.codeLanguage}
                        </span>
                      </div>

                      {/* Block-to-Code Sync Chips */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {sandboxConfig.nodeMappings.map((m) => {
                          const isMappedActive = (selNode?.id || selectedNodeId) === m.nodeId;
                          return (
                            <button
                              key={m.nodeId}
                              type="button"
                              onClick={() => {
                                setSelectedNodeId(m.nodeId);
                                showToast(`Code Sync: ${m.title}`);
                              }}
                              className={`h-6 px-2.5 rounded-md font-mono text-[9.5px] font-semibold border transition cursor-pointer ${
                                isMappedActive
                                  ? 'bg-vermilion text-white border-vermilion'
                                  : 'surface-panel text-ink-2 border-hairline hover:border-vermilion hover:text-ink'
                              }`}
                            >
                              {m.title}
                            </button>
                          );
                        })}
                      </div>

                      {/* Code Lines with active 3D block highlighting */}
                      <div className="rounded-xl bg-[#0D0D10] text-[#E8E6E1] border border-hairline overflow-x-auto thin-scroll p-3.5 font-mono text-[11px] leading-relaxed">
                        {sandboxConfig.codeLines.map((line, idx) => {
                          const lineNo = idx + 1;
                          const activeMapping = sandboxConfig.nodeMappings.find(
                            (m) =>
                              m.nodeId === (selNode?.id || selectedNodeId) &&
                              lineNo >= m.startLine &&
                              lineNo <= m.endLine
                          );
                          return (
                            <div
                              key={lineNo}
                              className={`flex items-start gap-3 px-2 py-0.5 rounded transition ${
                                activeMapping
                                  ? 'bg-[#E42B1A]/20 border-l-2 border-[#E42B1A] text-white'
                                  : 'border-l-2 border-transparent text-[#D6D3CD]'
                              }`}
                            >
                              <span className="w-5 text-right text-[10px] text-white/35 select-none shrink-0">
                                {lineNo}
                              </span>
                              <span className="whitespace-pre">{line}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-hairline flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[9.5px] text-muted">
                        Active 3D Block:{' '}
                        <strong className="text-ink">
                          {selNode ? selNode.label : activePaper.nodes[0]?.label}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          anatomyRef.current?.scrollIntoView({ behavior: 'smooth' });
                          showToast('Synced back to 3D CAD Anatomy');
                        }}
                        className="h-8 px-3 rounded-lg bg-vermilion hover:opacity-95 text-white font-mono text-[10px] font-semibold cursor-pointer"
                      >
                        ↑ Inspect Block in 3D Stage
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </section>
      )}

      {/* =====================================================================
          MODAL: + AUTO-GENERATE PAPER
         ===================================================================== */}
      {genOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'var(--modal-backdrop)', backdropFilter: 'blur(6px)' }}
          data-lenis-prevent
        >
          <div className="surface-elevated border border-hairline rounded-2xl w-full max-w-xl p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-hairline">
              <div>
                <div className="font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] text-vermilion">
                  GEMINI &amp; GROQ SCHEMA GENERATOR
                </div>
                <h3 className="font-serif text-xl font-medium text-ink">
                  Auto-Generate Research Paper
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setGenOpen(false)}
                className="w-8 h-8 rounded-lg surface-panel hover-surface border border-hairline text-muted hover:text-ink cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-muted mb-1">
                  arXiv ID or URL (Optional Auto-Fetch)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={genArxivInput}
                    onChange={(e) => setGenArxivInput(e.target.value)}
                    placeholder="e.g. 2312.00752 or https://arxiv.org/abs/2312.00752"
                    className="flex-1 h-9 px-3 rounded-lg surface-panel border border-hairline font-mono text-[11.5px] text-ink focus:outline-none focus:border-vermilion"
                  />
                  <button
                    type="button"
                    onClick={handleFetchArxiv}
                    className="h-9 px-3 rounded-lg surface-panel hover-surface border border-hairline font-mono text-[10px] font-semibold text-ink cursor-pointer"
                  >
                    Fetch
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-muted mb-1">
                  Paper Title *
                </label>
                <input
                  type="text"
                  value={genTitleInput}
                  onChange={(e) => setGenTitleInput(e.target.value)}
                  placeholder="e.g. Mamba: Linear-Time Sequence Modeling with Selective State Spaces"
                  className="w-full h-10 px-3 rounded-lg surface-panel border border-hairline text-[13px] text-ink focus:outline-none focus:border-vermilion"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-muted mb-1">
                  Abstract or Summary *
                </label>
                <textarea
                  rows={4}
                  value={genAbstractInput}
                  onChange={(e) => setGenAbstractInput(e.target.value)}
                  placeholder="Paste abstract or core mechanism summary..."
                  className="w-full p-3 rounded-lg surface-panel border border-hairline text-[13px] text-ink focus:outline-none focus:border-vermilion resize-y"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-mono text-[9.5px] font-semibold uppercase tracking-wider text-muted mb-1">
                    Gemini API Key (Optional)
                  </label>
                  <input
                    type="password"
                    value={genGeminiKey}
                    onChange={(e) => setGenGeminiKey(e.target.value)}
                    placeholder="AIza... (optional)"
                    className="w-full h-9 px-3 rounded-lg surface-panel border border-hairline font-mono text-[11px] text-ink focus:outline-none focus:border-vermilion"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[9.5px] font-semibold uppercase tracking-wider text-muted mb-1">
                    Groq API Key (For Audio TTS)
                  </label>
                  <input
                    type="password"
                    value={genGroqKey}
                    onChange={(e) => setGenGroqKey(e.target.value)}
                    placeholder="gsk_... (optional for voice guide)"
                    className="w-full h-9 px-3 rounded-lg surface-panel border border-hairline font-mono text-[11px] text-ink focus:outline-none focus:border-vermilion"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[9.5px] text-muted uppercase">Quick Presets:</span>
                <button
                  type="button"
                  onClick={() => {
                    setGenArxivInput('2312.00752');
                    setGenTitleInput(
                      'Mamba: Linear-Time Sequence Modeling with Selective State Spaces'
                    );
                    setGenAbstractInput(
                      'Mamba introduces input-dependent selective state space models (S6) that achieve linear O(N) sequence scaling and high inference throughput via hardware-aware parallel scan.'
                    );
                  }}
                  className="px-2 py-1 rounded surface-panel hover-surface border border-hairline font-mono text-[10px] text-ink cursor-pointer"
                >
                  Mamba (SSM)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGenArxivInput('2305.18290');
                    setGenTitleInput(
                      'Direct Preference Optimization: Your Language Model is Secretly a Reward Model'
                    );
                    setGenAbstractInput(
                      'DPO directly optimizes language model policies on preference pairs without training a separate reward model or running complex PPO reinforcement learning.'
                    );
                  }}
                  className="px-2 py-1 rounded surface-panel hover-surface border border-hairline font-mono text-[10px] text-ink cursor-pointer"
                >
                  DPO Alignment
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-hairline">
              <button
                type="button"
                onClick={() => setGenOpen(false)}
                className="h-9 px-4 rounded-lg surface-panel border border-hairline font-mono text-[10.5px] font-semibold text-muted hover:text-ink cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={genLoading}
                onClick={handleRunGenerate}
                className="h-9 px-4 rounded-lg bg-vermilion hover:opacity-95 text-white font-mono text-[10.5px] font-semibold cursor-pointer disabled:opacity-60"
              >
                {genLoading ? 'Generating...' : '✨ Generate Paper + Anatomy'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 -translate-x-1/2 z-50 surface-elevated border border-hairline px-4 py-2 rounded-lg font-mono text-[11px] text-ink flex items-center gap-2 shadow-xl">
          <span className="w-2 h-2 rounded-full bg-vermilion shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}

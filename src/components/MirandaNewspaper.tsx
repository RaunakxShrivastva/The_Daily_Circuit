import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { 
  Flame, 
  ExternalLink, 
  Sparkles, 
  Star, 
  GitFork, 
  Clock, 
  Share2, 
  Volume2, 
  VolumeX, 
  BookOpen, 
  Search,
  CheckCircle2,
  Terminal,
  ArrowUpRight,
  TrendingUp,
  Cpu,
  Layers,
  ShieldCheck,
  Send,
  X,
  Play,
  RotateCcw,
  Zap,
  AlertTriangle,
  DollarSign,
  Server,
  Activity,
  Briefcase,
  Code2
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { sendZapierSubscribe } from '../lib/zapier';
import type { Story, Edition } from '../data/types';
import type { GithubRepo, LiveEditionData } from '../lib/api';
import { fetchLiveEdition, liveDataToStories } from '../lib/api';
import { EDITION as STATIC_EDITION } from '../data/edition';
import { BROADSHEET_EDITION, BEST_MODELS_EFFICIENCY } from '../data/broadsheetPages';
import { BroadsheetBeatSection } from './broadsheet/BroadsheetBeatSection';

const MacbookScrollDemo = lazy(() =>
  import('./MacbookScrollDemo').then((m) => ({ default: m.MacbookScrollDemo }))
);
const IPhoneDuoStage = lazy(() =>
  import('./IPhoneDuoStage').then((m) => ({ default: m.IPhoneDuoStage }))
);
const EditorialCurtainFooter = lazy(() =>
  import('./footer/EditorialCurtainFooter').then((m) => ({ default: m.EditorialCurtainFooter }))
);
const StoryReader = lazy(() =>
  import('./StoryReader').then((m) => ({ default: m.StoryReader }))
);
import { IncidentReplayStage } from './motion/IncidentReplayStage';
import { GhostTerminalStage } from './motion/GhostTerminalStage';
import { PromptDuelStage } from './motion/PromptDuelStage';
import { MobileSatelliteStage } from './motion/MobileSatelliteStage';
import { SiliconExplorerStage } from './motion/SiliconExplorerStage';
import { TelegraphTicker } from './motion/TelegraphTicker';
import { WaxSealManuscriptUnroll, type WaxSealHandle } from './motion/WaxSealManuscriptUnroll';
import { fetchOriginalArticle, getCachedArticle } from '../lib/articleClient';


const PAGE_SECTIONS = [
  { id: 'page-01', num: '01', roman: 'I', label: 'Front Page', short: 'Front Page', edge: 'PAGE 01 · WIRE' },
  { id: 'page-02', num: '02', roman: 'II', label: 'AI & Research Lab', short: 'AI & Lab', edge: 'PAGE 02 · AI LAB' },
  { id: 'page-03', num: '03', roman: 'III', label: 'Startups & Funding', short: 'Startups', edge: 'PAGE 03 · CAPITAL' },
  { id: 'page-04', num: '04', roman: 'IV', label: 'Systems, Hardware & OSS', short: 'Systems', edge: 'PAGE 04 · SYSTEMS' },
  { id: 'page-05', num: '05', roman: 'V', label: 'Policy & Security', short: 'Security', edge: 'PAGE 05 · SECURITY' },
  { id: 'page-06', num: '06', roman: 'VI', label: 'Deep Dive Feature', short: 'Deep Dive', edge: 'PAGE 06 · ESSAY' },
  { id: 'page-07', num: '07', roman: 'VII', label: 'Dispatches & Opportunities', short: 'Bounties', edge: 'PAGE 07 · DISPATCH' },
  { id: 'page-08', num: '08', roman: 'VIII', label: 'Classifieds & Signals', short: 'Classifieds', edge: 'PAGE 08 · SIGNALS' }
];

const GPU_WEATHER = [
  { chip: 'NVIDIA H100 SXM5 (80GB)', provider: 'Lambda / Crusoe', rate: '$2.49/hr', status: 'Optimal', statusClass: 'opt', mem: '3.35 TB/s HBM3' },
  { chip: 'NVIDIA H200 (141GB)', provider: 'RunPod / CoreWeave', rate: '$3.85/hr', status: 'Tight Queue', statusClass: 'tight', mem: '4.8 TB/s HBM3e' },
  { chip: 'NVIDIA B200 NVL72', provider: 'Azure / GCP Preview', rate: '$7.20/hr', status: 'Gated Access', statusClass: 'gate', mem: '8.0 TB/s HBM3e' },
  { chip: 'NVIDIA RTX 4090 (24GB)', provider: 'Vast.ai / Tensordock', rate: '$0.58/hr', status: 'High Surplus', statusClass: 'opt', mem: '1.0 TB/s GDDR6X' },
  { chip: 'Groq LP8 LPU Rack', provider: 'GroqCloud Direct', rate: '$0.95/hr', status: '480 Tok/s', statusClass: 'opt', mem: '230 MB SRAM @ 80TB/s' },
  { chip: 'Apple M4 Max (128GB)', provider: 'Local Metal Harness', rate: '$0.00 eq.', status: 'Local Node', statusClass: 'opt', mem: '546 GB/s Unified' }
];

const TOKEN_PRICING = [
  { model: 'DeepSeek-V3 / R1', provider: 'Fireworks / Together', ctx: '128K', input: '$0.14', output: '$0.28', speed: '118 tok/s', signal: '★ ★ ★ ★ ★ (Cost Champion)' },
  { model: 'Gemini 1.5 Flash', provider: 'Google Cloud Vertex', ctx: '1,000K', input: '$0.075', output: '$0.30', speed: '142 tok/s', signal: '★ ★ ★ ★ ★ (Context King)' },
  { model: 'Claude 3.5 Sonnet', provider: 'Anthropic Direct', ctx: '200K', input: '$3.00', output: '$15.00', speed: '68 tok/s', signal: '★ ★ ★ ★ ☆ (Coding Gold)' },
  { model: 'GPT-4o mini', provider: 'OpenAI Platform', ctx: '128K', input: '$0.15', output: '$0.60', speed: '96 tok/s', signal: '★ ★ ★ ★ ☆ (Fast General)' }
];

const LEAD_INCIDENT = {
  title: 'Cascade of the Sharded Leaky Bucket: How a Cluster Slot Rebalance Toppled Edge Inference',
  system: 'Distributed LLM Gateway & Rate-Limiter',
  impact: '28-minute partial timeout surge across US-East and EU-West edge routing clusters.',
  rootCause: 'During automated Redis cluster slot migration under peak traffic, token bucket state was momentarily partitioned. Client SDKs received HTTP 429 reset headers with zero backoff, triggering an immediate thundering herd against backend vLLM worker nodes.',
  badCode: `- // Vulnerable: Non-atomic split-read during cluster resharding
- int currentTokens = redisClient.get("bucket:" + apiKey);
- if (currentTokens > 0) { redisClient.decr("bucket:" + apiKey); }`,
  fixCode: `+ // Patched: Atomic Lua CAS script with local token refill & exponential backoff
+ String LUA_CAS = "if redis.call('get', KEYS[1]) > '0' then return redis.call('decr', KEYS[1]) else return -1 end";
+ redisClient.eval(LUA_CAS, 1, "bucket:" + apiKey);`,
  resolution: 'Switched rate-limiting to atomic Lua CAS with local in-memory token buffering, and deployed client jittered exponential backoff.'
};

const SUB_INCIDENTS = [
  {
    title: 'CUDA OOM on Speculative Chunked Prefill',
    summary: 'Non-contiguous allocation in vLLM paged attention exceeded PyTorch caching allocator head by 8MB during 64-request concurrent batch.',
    fix: 'Strict `--gpu-memory-utilization 0.92` + offloading prefill heads to pinned CPU RAM.'
  },
  {
    title: 'Silent Memory Bleed in Multi-Turn Agent Loop',
    summary: 'Autonomous sub-agent tool calls accumulated raw JSON stack traces in persistent prompt history without token truncation guards.',
    fix: 'Rolling sliding-window summary checkpoint with strict 4,096-token tool call window.'
  },
  {
    title: 'DNS Resolver Socket Exhaustion under 10k Container Spin-up',
    summary: 'Ephemeral inference workers spawned simultaneously in Kubernetes cluster overwhelmed upstream CoreDNS pods with UDP floods.',
    fix: 'Deployed local NodeLocal DNSCache DaemonSet with connection pooling.'
  }
];

const OPEN_SOURCE_BOUNTIES = [
  {
    issue: 'Optimize vLLM Triton PagedAttention Kernel for AMD ROCm 6.2 CDNA3',
    repo: 'vllm-project/vllm',
    bounty: '$850 USD',
    stack: 'Triton / C++ / ROCm',
    why: 'Enables 1.4x faster prefill on Instinct MI300X clusters.',
    url: 'https://github.com/vllm-project/vllm'
  },
  {
    issue: 'Implement FP8 GEMM Matrix Kernel in Pure WebGPU for In-Browser Inference',
    repo: 'xenova/transformers.js',
    bounty: '$500 USD',
    stack: 'WebGPU / WGSL / TypeScript',
    why: 'Allows 8B quantized models to run client-side at 25+ tokens/sec inside Google Chrome.',
    url: 'https://github.com/xenova/transformers.js'
  },
  {
    issue: 'Fix Distributed Checkpoint Resume Race Condition in Megatron-LM Pipeline Parallel',
    repo: 'NVIDIA/Megatron-LM',
    bounty: '$1,000 USD',
    stack: 'Python / PyTorch Distributed / NCCL',
    why: 'Eliminates 45-minute training restart hangs when resuming 70B+ model training jobs.',
    url: 'https://github.com/NVIDIA/Megatron-LM'
  },
  {
    issue: 'Add Streaming Structured JSON Schema Validation Engine in Pure Rust',
    repo: 'ollama/ollama',
    bounty: '$350 USD',
    stack: 'Rust / Parser Combinators',
    why: 'Guarantees zero invalid JSON output from local agent harnesses during real-time streaming.',
    url: 'https://github.com/ollama/ollama'
  }
];

const HIGH_SIGNAL_ROLES = [
  {
    title: 'Founding Kernel & Inference Engineer',
    company: 'Reflection AI · Remote / SF',
    salary: '$220,000 – $310,000 + 0.75% Equity',
    stack: ['Triton', 'CUDA C++', 'vLLM', 'FlashAttention']
  },
  {
    title: 'Distributed Systems Infrastructure Lead',
    company: 'Agent Substrate · Remote Worldwide',
    salary: '$195,000 – $265,000 + Equity',
    stack: ['Rust', 'Go', 'Raft Consensus', 'eBPF']
  },
  {
    title: 'Edge AI Acceleration Specialist',
    company: 'Thinking Machines · London / Remote',
    salary: '£130,000 – £180,000 + Token Pool',
    stack: ['Metal', 'WebGPU', 'ONNX Runtime', 'Zig']
  }
];

const HARDWARE_SPECS = [
  { chip: 'NVIDIA Blackwell B200', arch: 'Dual-Die CoWoS-L (TSMC 4NP)', mem: '192GB HBM3e', bw: '8.0 TB/s', fp8Tflops: '4,500', target: 'Frontier Pretraining & Dense Inference' },
  { chip: 'AMD Instinct MI325X', arch: '8x XCD Chiplets (TSMC 5/6nm)', mem: '256GB HBM3e', bw: '6.0 TB/s', fp8Tflops: '2,614', target: 'Large-Memory Model Serving' },
  { chip: 'Groq LPU (LP8 Engine)', arch: 'Monolithic TSP (GlobalFoundries 14nm)', mem: '230MB On-Chip SRAM', bw: '80.0 TB/s', fp8Tflops: '750', target: 'Ultra-Low Latency Inference (<20ms)' },
  { chip: 'Tenstorrent Wormhole n300', arch: 'Dual Tensix Core (TSMC 12nm)', mem: '24GB GDDR6', bw: '576 GB/s', fp8Tflops: '520', target: 'Open-Architecture RISC-V Compute' }
];

const FOUNDRY_DISPATCHES = [
  {
    title: 'TSMC A16 & SuperPower Backside Power Delivery',
    text: 'TSMC announced volume production timelines for A16 (1.6nm class) featuring SuperPower Backside Power Delivery Network (BSPDN). Routing power rails to the rear of the silicon wafer eliminates IR drop resistance and frees up 20% interconnect area for compute transistors.'
  },
  {
    title: 'ASML High-NA EUV Scanner (EXE:5000) Prints 8nm Pitch',
    text: 'Intel Fab 34 in Ireland and Oregon R&D facilities completed initial trial runs on ASML High-NA 0.55 numerical aperture lithography tools, demonstrating single-exposure resolution of 8nm metal pitch without triple-patterning masks.'
  },
  {
    title: 'HBM4 Architecture Shifts to Custom 4nm Logic Base Dies',
    text: 'JEDEC completed the HBM4 specification, featuring 2048-bit memory bus interfaces. Unlike HBM3e where base dies were manufactured on standard DRAM processes, HBM4 base logic dies will be fabricated on advanced TSMC 4nm and 3nm nodes for direct on-interposer compute routing.'
  }
];

export function MirandaNewspaper({ viewMode = 'miranda' }: { viewMode?: '3d' | 'miranda' } = {}) {
  const [liveData, setLiveData] = useState<LiveEditionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [readingStory, setReadingStory] = useState<Story | null>(null);
  const [filterTag, setFilterTag] = useState<string>('All');
  const [emailInput, setEmailInput] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const hoverCardRef = useRef<HTMLDivElement>(null);
  const [hoveredStory, setHoveredStory] = useState<Story | null>(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('page-01');
  const [showPageRail, setShowPageRail] = useState(false);
  const [maxRollTravel, setMaxRollTravel] = useState(2100);
  const maxRollTravelRef = useRef(2100);
  const sheetRef = useRef<HTMLDivElement>(null);
  const revealMaskRef = useRef<HTMLDivElement>(null);
  const waxSealRef = useRef<WaxSealHandle>(null);

  const [pipelineEdition, setPipelineEdition] = useState<any>(null);
  const [belowFoldReady, setBelowFoldReady] = useState(false);

  // Mount below-the-fold MacBook + Footer + ScrollCircuitPath on first scroll or near viewport
  useEffect(() => {
    if (belowFoldReady) return;
    const onScroll = () => {
      if (window.scrollY > 40) {
        setBelowFoldReady(true);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    const timer = setTimeout(() => setBelowFoldReady(true), 1500);
    return () => {
      window.removeEventListener('scroll', onScroll);
      clearTimeout(timer);
    };
  }, [belowFoldReady]);

  // 3D Mode Scroll Runway Pinning State:
  // Tracks smooth fold angle (0..1) and pinned spread (0..3) from scroll runway
  const [runwayProgress, setRunwayProgress] = useState(0);
  const [pinnedSpread, setPinnedSpread] = useState(0);
  const runwayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (viewMode !== '3d') return;

    const STAGES = [0, 0.25, 0.5, 0.75, 1.0];
    let lastWheelLock = 0;

    const handleScroll = () => {
      if (!runwayRef.current) return;
      const rect = runwayRef.current.getBoundingClientRect();
      const maxScroll = rect.height - window.innerHeight;
      if (maxScroll <= 0) return;
      const progress = Math.max(0, Math.min(1, -rect.top / maxScroll));
      setRunwayProgress(progress);
    };

    const handleWheel = (e: WheelEvent) => {
      if (!runwayRef.current) return;
      const rect = runwayRef.current.getBoundingClientRect();
      const vh = window.innerHeight;
      // Only intercept wheel when sticky 3D stage fills the viewport
      const isPinned = rect.top <= 12 && rect.bottom >= vh - 12;
      if (!isPinned) return;

      const maxScroll = rect.height - vh;
      if (maxScroll <= 0) return;
      const progress = Math.max(0, Math.min(1, -rect.top / maxScroll));

      // Find nearest stage (0..4)
      let curStage = 0;
      let minDist = 999;
      STAGES.forEach((s, idx) => {
        const d = Math.abs(progress - s);
        if (d < minDist) {
          minDist = d;
          curStage = idx;
        }
      });

      const dir = e.deltaY > 12 ? 1 : e.deltaY < -12 ? -1 : 0;
      if (dir === 0) return;

      // Allow scrolling past Stage 4 down to MacBook, or past Stage 0 up to Home
      if ((dir > 0 && curStage >= 4) || (dir < 0 && curStage <= 0)) {
        return;
      }

      e.preventDefault();
      const now = Date.now();
      if (now - lastWheelLock < 650) return;
      lastWheelLock = now;

      const nextStage = Math.max(0, Math.min(4, curStage + dir));
      const sectionTop = window.scrollY + rect.top;
      const targetY = sectionTop + STAGES[nextStage] * maxScroll;

      setRunwayProgress(STAGES[nextStage]);
      window.scrollTo({ top: targetY, behavior: 'auto' });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('wheel', handleWheel, { passive: false });
    handleScroll();
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('wheel', handleWheel);
    };
  }, [viewMode]);

  useEffect(() => {
    const calcMaxTravel = () => {
      const p1El = document.getElementById('page-01');
      if (p1El) {
        // Roll all the way through the end of the front page (Page 1) down to the bottom divider
        const travel = Math.max(p1El.offsetTop + p1El.offsetHeight + 80, 2000);
        maxRollTravelRef.current = travel;
        setMaxRollTravel(travel);
      } else {
        const travel = Math.max((window.innerHeight || 900) * 1.8, 2000);
        maxRollTravelRef.current = travel;
        setMaxRollTravel(travel);
      }
    };
    calcMaxTravel();
    window.addEventListener('resize', calcMaxTravel);
    return () => window.removeEventListener('resize', calcMaxTravel);
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      const headerOffset = 68;
      const elementPosition = el.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
      setActiveSection(id);
    }
  };

  useEffect(() => {
    if (viewMode === '3d') return;
    let animFrameId = 0;
    let targetUnroll = 0;
    let currentUnroll = 0;

    const applyUnrollVisuals = (p: number) => {
      waxSealRef.current?.setProgress(p);

      if (revealMaskRef.current) {
        if (p >= 0.98) {
          revealMaskRef.current.style.clipPath = 'none';
        } else {
          const revealedHeight = Math.round(p * maxRollTravelRef.current);
          revealMaskRef.current.style.clipPath = `inset(0 0 calc(100% - ${revealedHeight + 24}px) 0)`;
        }
      }

      if (sheetRef.current) {
        sheetRef.current.style.opacity = p < 0.02 ? '0' : '1';
      }
    };

    // Smooth physics lerp loop running at 60/120fps via GPU clip-path (zero Layout Reflow)
    const updateLoop = () => {
      const diff = targetUnroll - currentUnroll;
      if (Math.abs(diff) > 0.001) {
        currentUnroll += diff * 0.18;
        applyUnrollVisuals(currentUnroll);
        animFrameId = requestAnimationFrame(updateLoop);
      } else {
        if (currentUnroll !== targetUnroll) {
          currentUnroll = targetUnroll;
          applyUnrollVisuals(currentUnroll);
        }
        animFrameId = 0;
      }
    };

    let lastSectionId = '';
    let lastShowRail = false;
    let lastSectionCheckTime = 0;

    const handleScroll = () => {
      const scrollY = window.scrollY;
      const homeHeight = window.innerHeight || 850;

      const shouldShowRail = scrollY > homeHeight * 0.7;
      if (shouldShowRail !== lastShowRail) {
        lastShowRail = shouldShowRail;
        setShowPageRail(shouldShowRail);
      }

      // Second-Page Scroll Runway: Unroll begins as second page enters viewport
      const scrollStart = homeHeight * 0.45;
      const scrollDistance = 1050;
      targetUnroll = Math.min(1, Math.max(0, (scrollY - scrollStart) / scrollDistance));
      if (!animFrameId) {
        animFrameId = requestAnimationFrame(updateLoop);
      }

      // Throttle section offset DOM reads to eliminate layout thrashing
      const now = performance.now();
      if (now - lastSectionCheckTime > 120) {
        lastSectionCheckTime = now;
        const scrollPos = scrollY + 200;
        for (let i = PAGE_SECTIONS.length - 1; i >= 0; i--) {
          const el = document.getElementById(PAGE_SECTIONS[i].id);
          if (el && el.offsetTop <= scrollPos) {
            if (lastSectionId !== PAGE_SECTIONS[i].id) {
              lastSectionId = PAGE_SECTIONS[i].id;
              setActiveSection(PAGE_SECTIONS[i].id);
            }
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (animFrameId) cancelAnimationFrame(animFrameId);
    };
  }, [viewMode]);

  useEffect(() => {
    let cancelled = false;
    
    // Fetch 24h compiled edition from pipeline
    fetch('/editions/latest.json')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (!cancelled && data && data.pages) {
          setPipelineEdition(data);
        }
      })
      .catch(() => {});

    // Fetch real-time live APIs (HN, Dev.to, GitHub)
    fetchLiveEdition()
      .then(data => {
        if (!cancelled) {
          setLiveData(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  // Track cursor via direct DOM ref ONLY while a story card is hovered (zero React re-renders)
  useEffect(() => {
    if (!hoveredStory) return;
    let rafId = 0;
    let lx = 0;
    let ly = 0;
    const applyPos = () => {
      rafId = 0;
      if (hoverCardRef.current) {
        hoverCardRef.current.style.transform = `translate3d(${lx + 24}px, ${ly - 80}px, 0)`;
      }
    };
    const handleMouseMove = (e: MouseEvent) => {
      lx = e.clientX;
      ly = e.clientY;
      if (!rafId) rafId = requestAnimationFrame(applyPos);
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [hoveredStory]);

  const edition: Edition = (() => {
    if (pipelineEdition && pipelineEdition.pages) {
      const p1 = pipelineEdition.pages.page1_front;
      const pipelineLead: Story = {
        id: 'pipeline-lead',
        no: 1,
        headline: p1.headline,
        standfirst: p1.subheadline,
        kicker: 'SYSTEM ARCHITECTURE',
        byline: 'The Daily Circuit Dispatch',
        dateline: pipelineEdition.date || 'Today',
        readTime: '4 min',
        url: p1.sourceUrl || undefined,
        photo: p1.photo || '/photos/lead.jpg',
        photoCaption: p1.photoCaption || p1.subheadline || 'Verified daily engineering dispatch.',
        body: p1.leadBody || [],
        tags: ['Distributed Systems', 'Agent Substrate', 'Inference'],
        sources: [
          { kind: 'paper', title: 'System Dispatch', date: pipelineEdition.date || 'Today', detail: 'Compiled from verified 24h engineering signals' }
        ],
        timeline: [
          { when: '06:00 UTC', title: 'Signals Ingested', body: '24h HackerNews, GitHub, and Hugging Face telemetry analyzed.' }
        ]
      };

      const stories = [pipelineLead, ...(liveData ? liveDataToStories(liveData) : STATIC_EDITION.stories.slice(1))];
      return {
        ...STATIC_EDITION,
        issueDate: pipelineEdition.date || STATIC_EDITION.issueDate,
        issueNo: `Vol. I · No. ${pipelineEdition.issueNumber || 42}`,
        stories
      };
    }

    if (!liveData || (liveData.hn.length === 0 && liveData.devto.length === 0)) {
      return STATIC_EDITION;
    }
    const stories = liveDataToStories(liveData);
    return {
      ...STATIC_EDITION,
      stories: stories.length > 0 ? stories : STATIC_EDITION.stories,
    };
  })();

  const allStories = edition.stories;
  const leadStory = allStories[0];
  const wireStories = allStories.slice(1, 9);
  const deepStories = allStories.slice(9, 14);

  const [leadOgImage, setLeadOgImage] = useState<string | undefined>(() =>
    getCachedArticle(leadStory?.url)?.ogImage
  );

  useEffect(() => {
    const url = leadStory?.url;
    if (!url || !/^https?:\/\//i.test(url)) {
      setLeadOgImage(undefined);
      return;
    }
    const cached = getCachedArticle(url);
    if (cached) {
      setLeadOgImage(cached.ogImage);
      return;
    }
    let cancelled = false;
    fetchOriginalArticle(url).then((data) => {
      if (!cancelled && data?.ogImage) {
        setLeadOgImage(data.ogImage);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [leadStory?.url]);

  const handleWireHover = (story: Story) => {
    const cached = getCachedArticle(story.url);
    if (cached?.ogImage) {
      setHoveredStory({ ...story, photo: cached.ogImage });
      return;
    }
    setHoveredStory(story);
    if (story.url && /^https?:\/\//i.test(story.url)) {
      fetchOriginalArticle(story.url).then((data) => {
        if (data?.ogImage) {
          setHoveredStory((curr) =>
            curr && curr.id === story.id ? { ...curr, photo: data.ogImage! } : curr
          );
        }
      });
    }
  };

  const githubRepos: GithubRepo[] = (liveData?.github && liveData.github.length > 0)
    ? liveData.github
    : (pipelineEdition?.pages?.page4_repos?.topRepos?.map((r: any, idx: number) => ({
        id: idx + 100,
        name: r.repo.split('/')[1] || r.repo,
        fullName: r.repo,
        description: r.whyItMatters || 'High velocity engineering framework from 24h intelligence digest.',
        stars: parseInt(r.stars24h.replace(/[^0-9]/g, '')) * 10 || 4500,
        forks: 340,
        language: r.stack || 'TypeScript',
        topics: [r.stack?.toLowerCase() || 'dev', 'ai', 'tools'],
        url: `https://github.com/${r.repo}`
      })) || []);

  const modelsData = pipelineEdition?.pages?.page2_models?.releases || [
    { name: 'DeepSeek-R1-Distill-Qwen-32B', lab: 'DeepSeek AI', license: 'MIT', verifiedDelta: 'AIME 2024: 72.6% (+18.4% over base)', hypeCheck: 'Remarkable reasoning density, though tool calls can occasionally loop on open-ended system tasks.' },
    { name: 'Beam-501B-MoE', lab: 'Reflection Team', license: 'Open Weights', verifiedDelta: '501.3B total / 23.4B active parameters optimized for agents', hypeCheck: 'While parameter counts sound massive, routing overhead requires high-bandwidth memory topologies.' },
    { name: 'Inkling-2-Mini-GGUF', lab: 'Thinking Machines', license: 'Apache 2.0', verifiedDelta: '1.91M 24h downloads on HuggingFace', hypeCheck: 'Quantized execution yields high edge throughput, though slight degradation on fine spatial reasoning.' }
  ];

  const accuracyBattles = pipelineEdition?.pages?.page3_accuracy?.battles || [
    { benchmark: 'SWE-Bench Verified (Full Codebase Patching)', modelA: { name: 'Claude 3.5 Sonnet', score: 49.2, lab: 'Anthropic' }, modelB: { name: 'GPT-4o (Nov Refill)', score: 38.8, lab: 'OpenAI' }, delta: '+10.4% Delta', analysis: 'Sonnet demonstrates superior repo-level dependency mapping across multi-file diffs.' },
    { benchmark: 'AIME 2024 Olympiad (Competition Mathematics)', modelA: { name: 'DeepSeek-R1', score: 79.8, lab: 'DeepSeek' }, modelB: { name: 'OpenAI o1-preview', score: 74.4, lab: 'OpenAI' }, delta: '+5.4% Delta', analysis: 'Long-horizon chain-of-thought verification prevents algebraic hallucination.' }
  ];

  const buildersCorner = pipelineEdition?.pages?.page7_builders || {
    weekendBuild: {
      title: 'Local Speculative Verification Proxy',
      stack: ['Python 3.12', 'FastAPI', 'llama.cpp GGUF'],
      steps: [
        'Spin up a lightweight 1.5B draft model alongside your primary 32B model on local NVMe storage.',
        'Route greedy draft candidate tokens through a verification kernel with batch size 8.',
        'Measure token-per-second acceleration on standard code completions and prompt refills.'
      ]
    },
    conceptDecoded: {
      term: 'Speculative Decoding',
      plainEnglish: 'A technique where a fast, tiny model guesses several upcoming words ahead of time, and the large model checks them all in a single parallel step, boosting generation speed without losing accuracy.'
    },
    architectureTeardown: {
      system: 'PagedAttention & Chunked Prefill',
      tradeoff: 'Eliminates internal memory fragmentation at the expense of non-contiguous cache lookups.'
    }
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput) return;
    setSubscribed(true);
    window.dispatchEvent(new CustomEvent("daily-circuit:stamp"));
    await sendZapierSubscribe({
      email: emailInput,
      source: "Miranda Physical Broadsheet (Section 8)",
    });
    confetti({
      particleCount: 70,
      spread: 60,
      origin: { y: 0.8 },
      colors: ['#121214', '#162f58', '#d4af37']
    });
  };

  const filteredStories = filterTag === 'All' 
    ? wireStories 
    : wireStories.filter(s => s.kicker.toLowerCase().includes(filterTag.toLowerCase()) || s.tags.some(t => t.toLowerCase().includes(filterTag.toLowerCase())));

  return (
    <div className="miranda-canvas">
      {/* Texture Grain Overlay */}
      <div className="miranda-grain" />

      {/* Floating Magnetic Hover Thumbnail (Miranda Style - GPU transform) */}
      {hoveredStory && (
        <div 
          ref={hoverCardRef}
          className="miranda-hover-card"
          style={{ left: 0, top: 0, willChange: 'transform' }}
        >
          {hoveredStory.photo && (
            <img
              src={hoveredStory.photo}
              alt=""
              className="miranda-hover-card__img"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          )}
          <div className="miranda-hover-card__meta">
            <span className="miranda-hover-card__kicker">{hoveredStory.kicker}</span>
            <div className="miranda-hover-card__read">{hoveredStory.readTime} read</div>
          </div>
        </div>
      )}


      {/* Floating Outside-Paper Page Rail (Sticky Page Markers - Only visible when reading newspaper in 2D mode) */}
      {viewMode !== '3d' && (
        <aside 
          className={`miranda-page-rail transition-all duration-300 ${showPageRail ? 'opacity-100 translate-x-0 pointer-events-auto' : 'opacity-0 -translate-x-4 pointer-events-none'}`} 
          aria-label="Broadsheet Page Index"
        >
          <div className="miranda-page-rail__heading">
            <Layers size={10} />
            <span>PAGES</span>
          </div>
          {PAGE_SECTIONS.map((sec) => (
            <button
              key={sec.id}
              onClick={() => scrollToSection(sec.id)}
              className={`miranda-page-rail__btn ${activeSection === sec.id ? 'is-active' : ''}`}
              title={`Scroll to Page ${sec.num}: ${sec.label}`}
            >
              <span className="miranda-page-rail__num">{sec.num}</span>
              <span className="miranda-page-rail__title">{sec.short}</span>
            </button>
          ))}
        </aside>
      )}

      {/* Docked Stageshow Mobile Companion Audio Satellite (Collapsible on the right margin in 2D mode) */}
      {viewMode !== '3d' && <MobileSatelliteStage />}

      {/* =========================================================================
          VIEW MODE SWITCH:
          - In 3D Mode: iPhone Duo Folding Broadsheet (Folded cover screen with title/headline unrolls to 180° on scroll, revealing 8-page 3D booklet that flips with continuous scroll, cleanly releasing down into MacBook & Footer)
          - In 2D Mode: Full Miranda Physical Printed Broadsheet (Continuous scroll)
          ========================================================================= */}
      {viewMode === '3d' ? (
        <div ref={runwayRef} id="broadsheet-3d-section" className="relative w-full h-[280vh] z-10">
          <div className="sticky top-0 w-full h-screen flex items-center justify-center overflow-hidden">
            <Suspense fallback={<div className="font-mono text-xs text-zinc-400">Loading 3D Edition...</div>}>
              <IPhoneDuoStage
                scrollProgress={runwayProgress}
                controlledSpread={pinnedSpread}
                onSpreadChange={setPinnedSpread}
              />
            </Suspense>
          </div>
        </div>
      ) : (
        <div className="relative max-w-[1260px] mx-auto mt-16 sm:mt-24">
          <WaxSealManuscriptUnroll 
            ref={waxSealRef}
            maxRollTravel={maxRollTravel}
          />

          {/* GPU-Composited Reveal Mask (Zero Layout Reflow; floral background stays 100% visible below cylinder) */}
          <div
            ref={revealMaskRef}
            style={{ clipPath: 'inset(0 0 calc(100% - 24px) 0)', willChange: 'clip-path' }}
          >
            {/* Main Printed Broadsheet Container */}
            <div 
              ref={sheetRef}
              className="miranda-sheet"
              data-perch="true"
              data-mascot-note="Edition #143 Broadsheet. Continuous 8-page infinite signal feed."
              style={{
                opacity: 0,
              }}
            >
        {/* Glowing Copper PCB Reading Spine on the left paper edge */}
        <div 
          className="hidden xl:block absolute left-0 top-0 bottom-0 w-[3px] pointer-events-none rounded-l-sm"
          style={{
            background: "linear-gradient(to bottom, #d97706 0%, #ef4444 35%, #f59e0b 70%, #b45309 100%)",
            boxShadow: "0 0 12px rgba(245, 158, 11, 0.55)"
          }}
          aria-hidden="true"
        />
        {/* Top Paper Header & Stamp */}
        <div className="miranda-sheet__stamp-row">
          <div className="miranda-circular-stamp">
            <svg viewBox="0 0 100 100" className="rotating-stamp">
              <path id="circlePath" d="M 50, 50 m -37, 0 a 37,37 0 1,1 74,0 a 37,37 0 1,1 -74,0" fill="none" />
              <text fontSize="9" letterSpacing="2">
                <textPath xlinkHref="#circlePath">
                  THE DAILY CIRCUIT · VERIFIED AI INTELLIGENCE ·
                </textPath>
              </text>
            </svg>
            <ShieldCheck size={20} className="miranda-circular-stamp__icon" />
          </div>

          <div className="miranda-sheet__edition-meta">
            <span>VOL. XXIV · NO. 842</span>
            <span>WORLDWIDE BROADSHEET ARCHIVE</span>
            <span>PRICE: FREE DIGITALLY / $5 INK</span>
          </div>

          <div className="miranda-weather-box">
            <div className="miranda-weather-box__top">SILICON VALLEY 64°F</div>
            <div className="miranda-weather-box__bot">STATUS: RAPID DISRUPTION</div>
          </div>
        </div>

        {/* The Master Headline & Nameplate */}
        <div className="miranda-masthead">
          <div className="miranda-masthead__rule" />
          <h1 className="miranda-masthead__title">THE DAILY CIRCUIT</h1>
          <div className="miranda-masthead__rule" />
          <div className="miranda-masthead__sub">
            <span>ESTABLISHED 2026</span>
            <span className="miranda-masthead__tagline">The International Journal of Artificial Intelligence &amp; Open Systems</span>
            <span>
              YESTERDAY&apos;S EDITION ·{' '}
              {new Date(Date.now() - 86400000).toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </span>
          </div>
        </div>

        {/* Live Mechanical Telegraph Ticker Tape Ribbon */}
        <TelegraphTicker />

        {/* Section Navigation Bar (Smooth Page Jump + Category Filter) */}
        <nav className="miranda-nav-bar">
          <div className="miranda-nav-bar__links">
            {PAGE_SECTIONS.map((sec) => (
              <button 
                key={sec.id}
                className={`miranda-nav-bar__item ${activeSection === sec.id ? 'is-active' : ''}`}
                onClick={() => scrollToSection(sec.id)}
              >
                {sec.num} / {sec.short}
              </button>
            ))}
          </div>
          <div className="miranda-nav-bar__search">
            <span className="miranda-pill-tag">FILTER:</span>
            {['All', 'LLMs', 'Open Source', 'Engineering'].map(cat => (
              <button 
                key={cat} 
                onClick={() => setFilterTag(cat)}
                className={`miranda-filter-btn ${filterTag === cat ? 'active' : ''}`}
              >
                {cat}
              </button>
            ))}
          </div>
        </nav>

        {/* ========================================================
            PAGE 01: FRONT PAGE & BREAKING WIRE
            ======================================================== */}
        <section id="page-01" className="miranda-page-section">
          <div className="miranda-page-edge-tag">PAGE 01 · FRONT WIRE</div>
          <div className="miranda-front-grid">
            {/* Left Big Lead Story */}
            <article 
              className="miranda-lead"
              data-perch="true"
              data-mascot-note="Lead Wire: Beam MoE sparse 501B architecture. 96.8% noise cut."
            >
              <div className="miranda-lead__badge-row">
                <span className="miranda-badge-kicker">{leadStory?.kicker || 'BREAKING WIRE'}</span>
                <span className="miranda-badge-time"><Clock size={12} /> {leadStory?.dateline}</span>
              </div>

              <h2 
                className="miranda-lead__title"
                onClick={() => leadStory && setReadingStory(leadStory)}
              >
                {leadStory?.headline}
              </h2>

              <p className="miranda-lead__deck">{leadStory?.standfirst}</p>

              <div className="miranda-lead__photo-container">
                <img 
                  src={leadOgImage || leadStory?.photo || '/photos/lead.jpg'} 
                  alt={leadStory?.headline || 'Lead story'} 
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (!img.src.endsWith('/photos/lead.jpg')) {
                      img.src = '/photos/lead.jpg';
                    }
                  }}
                  className="miranda-lead__photo"
                />
                <div className="miranda-halftone-overlay" />
                <span className="miranda-lead__caption">
                  FIG. 1.0 — {leadStory?.photoCaption || 'Autonomous cognitive cluster processing real-time telemetry.'}
                </span>
              </div>

              <div className="miranda-lead__columns">
                <div className="miranda-col">
                  <p className="miranda-dropcap">
                    {leadStory?.body[0]}
                  </p>
                  <p>{leadStory?.body[1]}</p>
                </div>
                <div className="miranda-col">
                  <p>{leadStory?.body[2]}</p>
                  <div className="miranda-quote-box">
                    <span className="quote-mark">“</span>
                    <p className="quote-text">
                      "The speed of frontier models is reorganizing software faster than any standard release cycle."
                    </p>
                    <span className="quote-author">— The Daily Circuit Editorial Board</span>
                  </div>
                  <div className="miranda-lead__actions">
                    <button 
                      className="miranda-btn-action"
                      onClick={() => leadStory && setReadingStory(leadStory)}
                    >
                      Inspect Full Story &amp; Evidence →
                    </button>
                    {leadStory?.url && (
                      <a 
                        href={leadStory.url} 
                        target="_blank" 
                        rel="noreferrer" 
                        className="miranda-link-source"
                      >
                        Source Link <ArrowUpRight size={13} />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </article>

            {/* Right Wire: The Rapid AI Wire */}
            <aside 
              className="miranda-wire"
              data-perch="true"
              data-mascot-note="Live AI Wire: 24h real-time curated signal feed."
            >
              <div className="miranda-wire__header">
                <TrendingUp size={16} />
                <h3>THE LIVE AI WIRE</h3>
                <span className="miranda-wire__count">{filteredStories.length} STORIES</span>
              </div>

              <div className="miranda-wire__list">
                {filteredStories.map((story, idx) => (
                  <div 
                    key={story.id} 
                    className="miranda-wire__item"
                    onMouseEnter={() => handleWireHover(story)}
                    onMouseLeave={() => setHoveredStory(null)}
                    onClick={() => setReadingStory(story)}
                  >
                    <div className="miranda-wire__num">#{String(idx + 1).padStart(2, '0')}</div>
                    <div className="miranda-wire__content">
                      <span className="miranda-wire__kicker">{story.kicker}</span>
                      <h4 className="miranda-wire__title">{story.headline}</h4>
                      <p className="miranda-wire__desc">{story.standfirst}</p>
                      <div className="miranda-wire__footer">
                        <span>{story.byline}</span>
                        <span className="miranda-dot">·</span>
                        <span>{story.dateline}</span>
                        {story.url && (
                          <a 
                            href={story.url} 
                            target="_blank" 
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="miranda-wire__link"
                          >
                            Source ↗
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setReadingStory(story);
                          }}
                          className="ml-auto font-mono text-[10px] font-bold text-[#141416] hover:text-[#B91C1C] cursor-pointer"
                        >
                          Read →
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        </section>

        {/* ========================================================
            PAGES 02–08: TRUE 8-PAGE BROADSHEET (NEWS + LIVE COMPANIONS)
            ======================================================== */}
        {BROADSHEET_EDITION.pages.slice(1).map((bp, idx) => {
          let companion: React.ReactNode = null;

          if (bp.pageNumber === 2) {
            companion = (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#141416] flex items-center gap-1.5">
                    <Cpu size={14} className="text-[#B91C1C]" /> TODAY&apos;S BEST MODEL &amp; EFFICIENCY LEDGER
                  </h4>
                  <a
                    href="/?mode=research"
                    className="font-mono text-[10px] font-bold text-[#B91C1C] hover:underline"
                  >
                    Inspect in Research Studio →
                  </a>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {BEST_MODELS_EFFICIENCY.map((m) => (
                    <a
                      key={m.model}
                      href={m.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-3 border border-black/15 bg-[#FAF7F1] hover:border-black/45 transition block no-underline"
                    >
                      <div className="font-serif text-[14px] font-semibold text-[#141416] flex items-center justify-between gap-1">
                        <span className="truncate">{m.model}</span>
                        <ArrowUpRight size={13} className="shrink-0 text-black/50" />
                      </div>
                      <div className="font-mono text-[10px] font-bold text-[#B91C1C] mt-1">
                        {m.throughput} · {m.active}
                      </div>
                      <div className="text-[11.5px] text-[#44403C] mt-1 leading-snug">
                        {m.efficiency}
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            );
          } else if (bp.pageNumber === 4) {
            companion = (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#141416] flex items-center gap-1.5">
                    <Code2 size={14} className="text-[#B91C1C]" /> TODAY&apos;S TOP GITHUB REPOSITORIES
                  </h4>
                  <span className="font-mono text-[10px] text-black/55">
                    LIVE &amp; CURATED OPEN SOURCE
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {githubRepos.slice(0, 4).map((repo) => (
                    <a
                      key={repo.fullName}
                      href={repo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-3 border border-black/15 bg-[#FAF7F1] hover:border-black/45 transition flex flex-col justify-between gap-2 no-underline"
                    >
                      <div>
                        <div className="font-mono text-[11px] font-bold text-[#141416] flex items-center justify-between gap-1">
                          <span className="truncate">{repo.fullName}</span>
                          <ArrowUpRight size={12} className="shrink-0 text-black/50" />
                        </div>
                        <p className="text-[11.5px] text-[#44403C] mt-1 line-clamp-2 leading-snug">
                          {repo.description}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 font-mono text-[10px] text-black/65 pt-1.5 border-t border-black/10">
                        <span className="inline-flex items-center gap-1">
                          <Star size={11} className="text-[#B91C1C]" /> {repo.stars.toLocaleString()}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <GitFork size={11} /> {repo.forks.toLocaleString()}
                        </span>
                        <span className="ml-auto">{repo.language}</span>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            );
          } else if (bp.pageNumber === 5) {
            companion = (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#141416] flex items-center gap-1.5">
                    <Server size={14} className="text-[#B91C1C]" /> COMPUTE &amp; GPU SPOT WEATHER
                  </h4>
                  <span className="font-mono text-[10px] text-black/55">HOURLY CLUSTER RATES</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  {GPU_WEATHER.map((gpu) => (
                    <div
                      key={gpu.chip}
                      className="p-2.5 border border-black/15 bg-[#FAF7F1] space-y-1"
                    >
                      <div className="font-mono text-[10.5px] font-bold text-[#141416] truncate">
                        {gpu.chip}
                      </div>
                      <div className="font-serif text-[15px] font-semibold text-[#B91C1C]">
                        {gpu.rate}
                      </div>
                      <div className="font-mono text-[9.5px] text-black/60 truncate">
                        {gpu.provider} · {gpu.mem}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          } else if (bp.pageNumber === 6) {
            companion = (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#141416] flex items-center gap-1.5">
                    <Activity size={14} className="text-[#B91C1C]" /> PRODUCTION POST-MORTEM REPLAY
                  </h4>
                  <span className="font-mono text-[10px] text-black/55">INTERACTIVE TIMELINE</span>
                </div>
                <IncidentReplayStage />
              </div>
            );
          } else if (bp.pageNumber === 7) {
            const liveSignals = (liveData ? liveDataToStories(liveData) : [])
              .filter((st) => Boolean(st.url))
              .slice(0, 4);

            const ecosystemSignals =
              liveSignals.length > 0
                ? liveSignals.map((st) => ({
                    source: st.byline || 'LIVE TECH WIRE',
                    title: st.headline,
                    meta: `${st.dateline || 'YESTERDAY'} · VERIFIED LINK`,
                    href: st.url!,
                  }))
                : [
                    {
                      source: 'CISA · KEV CATALOG',
                      title: 'Known Exploited Vulnerabilities & Patch Advisories',
                      meta: 'SECURITY SIGNAL · OFFICIAL FEED',
                      href: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',
                    },
                    {
                      source: 'PYTORCH RELEASES',
                      title: 'PyTorch Compiler, CUDA & Distributed Runtime Updates',
                      meta: 'SDK RELEASE · GITHUB',
                      href: 'https://github.com/pytorch/pytorch/releases',
                    },
                    {
                      source: 'RUST LANG BLOG',
                      title: 'Systems Language, Cargo & Async Runtime Dispatches',
                      meta: 'ECOSYSTEM · OFFICIAL BLOG',
                      href: 'https://blog.rust-lang.org/',
                    },
                    {
                      source: 'KUBERNETES CHANGELOG',
                      title: 'Container Scheduling, GPU Device Plugins & Security Patches',
                      meta: 'CLOUD INFRA · OFFICIAL',
                      href: 'https://kubernetes.io/releases/',
                    },
                  ];

            companion = (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#141416] flex items-center gap-1.5">
                    <Zap size={14} className="text-[#B91C1C]" /> YESTERDAY&apos;S TECH SIGNALS &amp; RELEASE RADAR
                  </h4>
                  <span className="font-mono text-[10px] text-black/55">
                    {liveSignals.length > 0 ? 'LIVE VERIFIED WIRE' : 'ECOSYSTEM WATCH'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {ecosystemSignals.map((sig) => (
                    <a
                      key={sig.title}
                      href={sig.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2.5 border border-black/15 bg-[#FAF7F1] hover:border-black/45 transition block no-underline"
                    >
                      <div className="font-mono text-[9.5px] font-bold text-[#B91C1C] uppercase truncate">
                        {sig.source}
                      </div>
                      <div className="font-serif text-[13px] font-semibold text-[#141416] mt-0.5 line-clamp-2">
                        {sig.title}
                      </div>
                      <div className="font-mono text-[9.5px] text-black/55 mt-1 truncate">
                        {sig.meta}
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            );
          }

          return (
            <BroadsheetBeatSection
              key={bp.pageNumber}
              page={bp}
              sectionCode={String.fromCharCode(66 + idx)}
              edgeTag={`PAGE 0${bp.pageNumber} · ${bp.beat.toUpperCase()}`}
              onReadStory={(st) => setReadingStory(st)}
              companionSection={companion}
            />
          );
        })}
      </div>
      </div>
      </div>
      )}

      {/* ========================================================
          PAGE 08: MORNING TELEGRAPH & SUBSCRIPTION (MACBOOK)
          ======================================================== */}
      <section id="page-08-telegraph" className="w-full flex flex-col items-center justify-start relative z-10 pb-16">
        {belowFoldReady && (
          <Suspense fallback={null}>
            <MacbookScrollDemo />
          </Suspense>
        )}
      </section>

      {/* Two Full-Screen Pages at the End of the Broadsheet */}
      {(belowFoldReady || viewMode === '3d') && (
        <Suspense fallback={null}>
          <EditorialCurtainFooter viewMode={viewMode} />
        </Suspense>
      )}

      {/* Full-Screen Interactive Story Reader (When clicking any article) */}
      {readingStory && (
        <Suspense fallback={null}>
          <StoryReader story={readingStory} onClose={() => setReadingStory(null)} />
        </Suspense>
      )}
    </div>
  );
}

import { useMemo, useState } from 'react';
import { BarChart3, Download, MoveHorizontal, RotateCw } from 'lucide-react';
import type { ResearchPaperDeconstruction } from '../../data/researchPapers';

/* ============================================================================
   1. Interactive Before vs. After Architecture Split Comparison Slider
   ============================================================================ */
interface DiffSpec {
  beforeTitle: string;
  beforeStat: string;
  beforePoints: string[];
  afterTitle: string;
  afterStat: string;
  afterPoints: string[];
}

function getDiffSpec(paper: ResearchPaperDeconstruction): DiffSpec {
  switch (paper.id) {
    case 'deepseek-r1':
      return {
        beforeTitle: 'Human-Annotated SFT',
        beforeStat: 'Capped by human CoT',
        beforePoints: [
          'Requires massive human-labeled reasoning traces',
          'Struggles to self-correct on unseen Olympiad math',
          'Fixed imitation ceiling',
        ],
        afterTitle: 'Pure RL (DeepSeek-R1)',
        afterStat: '97.3% MATH-500',
        afterPoints: [
          'Zero human reasoning labels needed for RL',
          'Spontaneous self-verification & backtracking',
          'Distills cleanly to 1.5B–70B dense models',
        ],
      };
    case 'flashattention-3':
      return {
        beforeTitle: 'FlashAttention-2 (H100)',
        beforeStat: '35% GPU Utilization',
        beforePoints: [
          'Tensor Cores stall waiting on HBM memory loads',
          'Serial execution of matmul and softmax',
          'No native FP8 block quantization',
        ],
        afterTitle: 'FlashAttention-3 (Hopper)',
        afterStat: 'Up to 1.2 PFLOPs/s',
        afterPoints: [
          'Async TMA producer/consumer warp specialization',
          'Ping-pong SRAM buffering hides memory latency',
          '2.6x lower FP8 error via incoherent processing',
        ],
      };
    case 'deepseek-v3':
    case 'deepseek-v2':
      return {
        beforeTitle: 'Dense / Aux-Loss MoE',
        beforeStat: '100% Params & Huge KV',
        beforePoints: [
          'All parameters compute on every token',
          'Auxiliary load-balance loss degrades quality',
          'KV cache explodes linearly with 128K context',
        ],
        afterTitle: 'MLA + Aux-Loss-Free MoE',
        afterStat: paper.metricBadge,
        afterPoints: [
          'Only sparse active experts fire per token',
          'Dynamic bias routing with zero aux-loss penalty',
          'Low-rank KV compression cuts memory up to 93.3%',
        ],
      };
    case 'bitnet-158':
      return {
        beforeTitle: 'Standard FP16 Transformer',
        beforeStat: '16-bit MAC Operations',
        beforePoints: [
          '16 bits per weight consumes massive VRAM',
          'Every matmul requires floating-point multipliers',
          'High energy & memory bandwidth bottleneck',
        ],
        afterTitle: 'BitNet b1.58 Ternary',
        afterStat: '1.58-bit {-1, 0, +1}',
        afterPoints: [
          'Weights constrained to {-1, 0, +1}',
          'Zero floating-point multiplications (add-only)',
          'Matches FP16 perplexity from 3B+ scale',
        ],
      };
    case 'tree-of-thoughts':
      return {
        beforeTitle: 'Linear Chain-of-Thought',
        beforeStat: '4% Game of 24',
        beforePoints: [
          'Greedy left-to-right token generation',
          'Cannot look ahead or evaluate alternatives',
          'One early mistake ruins the whole chain',
        ],
        afterTitle: 'Tree of Thoughts (BFS/DFS)',
        afterStat: '74% Game of 24',
        afterPoints: [
          'Branches across multiple coherent thought steps',
          'LM self-evaluates candidate states',
          'Backtracks and prunes dead-end paths early',
        ],
      };
    default:
      return {
        beforeTitle: 'Prior Baseline',
        beforeStat: 'Sequential / Dense Bottleneck',
        beforePoints: [
          'Constrained by earlier architectural bottlenecks',
          'Higher memory or sequential compute overhead',
          'Limited scaling efficiency',
        ],
        afterTitle: paper.title.split(':')[0],
        afterStat: paper.metricBadge,
        afterPoints: [
          paper.coreIdea,
          `Published ${paper.date} (${paper.arxivId})`,
          'Verified empirical gains over prior baselines',
        ],
      };
  }
}

export function BeforeAfterDiff({ paper }: { paper: ResearchPaperDeconstruction }) {
  const [split, setSplit] = useState(50);
  const spec = useMemo(() => getDiffSpec(paper), [paper]);

  return (
    <div className="rounded-xl border border-[#CEC5B3] bg-[#F7F3EA] p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-[#D4CCB9]">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E42B1A]">
            Architecture Diff Comparison
          </div>
          <h3 className="font-serif text-lg font-bold text-[#141210]">
            Before vs. After ({paper.arxivId})
          </h3>
        </div>
        <span className="font-mono text-[10px] text-[#5C5447]">
          Drag slider to compare ({100 - split}% / {split}%)
        </span>
      </div>

      {/* Split Viewport */}
      <div className="relative rounded-lg border border-[#CEC5B3] overflow-hidden select-none min-h-[210px] bg-white">
        {/* AFTER layer (Right / Full underlying) */}
        <div className="p-5 sm:p-6 bg-[#F0FDF4] h-full min-h-[210px] flex flex-col justify-between">
          <div className="ml-auto max-w-md text-right">
            <span className="font-mono text-[9.5px] uppercase tracking-widest px-2 py-0.5 rounded-xs bg-[#15803D] text-white">
              AFTER · THIS PAPER
            </span>
            <h4 className="font-serif text-lg font-bold text-[#141210] mt-2">
              {spec.afterTitle}
            </h4>
            <div className="font-mono text-[12px] font-bold text-[#15803D] mb-2">
              {spec.afterStat}
            </div>
            <ul className="space-y-1 font-serif text-[13px] text-[#1F2937]">
              {spec.afterPoints.map((pt, i) => (
                <li key={i}>✓ {pt}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* BEFORE layer (Clipped from left up to split%) */}
        <div
          className="absolute inset-0 p-5 sm:p-6 bg-[#FEF2F2] border-r-2 border-[#141210] flex flex-col justify-between"
          style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
        >
          <div className="max-w-md">
            <span className="font-mono text-[9.5px] uppercase tracking-widest px-2 py-0.5 rounded-xs bg-[#141210] text-[#F6F1E6]">
              BEFORE · BASELINE
            </span>
            <h4 className="font-serif text-lg font-bold text-[#141210] mt-2">
              {spec.beforeTitle}
            </h4>
            <div className="font-mono text-[12px] font-bold text-[#B91C1C] mb-2">
              {spec.beforeStat}
            </div>
            <ul className="space-y-1 font-serif text-[13px] text-[#374151]">
              {spec.beforePoints.map((pt, i) => (
                <li key={i}>✕ {pt}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Center Divider Handle */}
        <div
          className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[#141210]"
          style={{ left: `${split}%` }}
        >
          <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#141210] text-[#F6F1E6] flex items-center justify-center shadow-md">
            <MoveHorizontal size={14} />
          </div>
        </div>
      </div>

      <input
        type="range"
        min={10}
        max={90}
        value={split}
        onChange={(e) => setSplit(Number(e.target.value))}
        aria-label="Before and after comparison slider"
        className="w-full mt-3 accent-[#141210] cursor-pointer"
      />
    </div>
  );
}

/* ============================================================================
   2. Interactive Equation Lab (Variables -> Live SVG Curve)
   ============================================================================ */
export function EquationLab({ paper }: { paper: ResearchPaperDeconstruction }) {
  const isAttention =
    paper.id === 'attention-is-all-you-need' || paper.id === 'llama-3-herd';
  const isKernel = paper.id === 'flashattention-3' || paper.id === 'bitnet-158';

  const [paramA, setParamA] = useState(isAttention ? 64 : isKernel ? 128 : 8);
  const [paramB, setParamB] = useState(1.0);

  const formulaTitle = isAttention
    ? 'Scaled Dot-Product Attention'
    : isKernel
      ? 'Arithmetic Intensity & Tile Efficiency'
      : 'Sparse / Advantage Scaling Law';

  const formulaText = isAttention
    ? 'Attention(Q, K, V) = softmax( (Q · Kᵀ) / √dₖ ) · V'
    : isKernel
      ? 'Speedup = Compute_TFLOPs / max(Compute_Time, HBM_Bytes / BW)'
      : 'Aᵢ = (rᵢ − mean(r)) / std(r)   ·   FLOPs ∝ k / N';

  // Generate 7 live bars representing output distribution / curve
  const bars = useMemo(() => {
    const raw = Array.from({ length: 7 }, (_, i) => {
      const dist = Math.abs(i - 3);
      if (isAttention) {
        const scale = Math.sqrt(paramA) * paramB;
        return Math.exp((-dist * 12) / Math.max(2, scale));
      }
      if (isKernel) {
        return Math.min(1, (paramA / 256) * (1 - dist * 0.12) * paramB);
      }
      return Math.max(0.08, Math.exp((-dist * paramB) / Math.max(1, paramA / 4)));
    });
    const maxV = Math.max(...raw, 0.001);
    return raw.map((v) => Math.round((v / maxV) * 100));
  }, [paramA, paramB, isAttention, isKernel]);

  return (
    <div className="rounded-xl border border-[#CEC5B3] bg-[#F7F3EA] p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-[#D4CCB9]">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#2563EB]">
            Interactive Equation Lab
          </div>
          <h3 className="font-serif text-lg font-bold text-[#141210]">{formulaTitle}</h3>
        </div>
        <span className="font-mono text-[11px] px-3 py-1 rounded-md bg-[#141210] text-[#F6F1E6]">
          {formulaText}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-5 space-y-4 rounded-lg border border-[#D4CCB9] bg-white p-4">
          <div>
            <div className="flex justify-between font-mono text-[10.5px] text-[#5C5447] mb-1">
              <span>{isAttention ? 'Head Dim (dₖ)' : isKernel ? 'Tile Size' : 'Group / Active k'}</span>
              <span className="font-bold text-[#141210]">{paramA}</span>
            </div>
            <input
              type="range"
              min={isAttention ? 16 : isKernel ? 32 : 2}
              max={isAttention ? 256 : isKernel ? 256 : 16}
              step={isAttention ? 16 : isKernel ? 32 : 1}
              value={paramA}
              onChange={(e) => setParamA(Number(e.target.value))}
              className="w-full accent-[#2563EB] cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between font-mono text-[10.5px] text-[#5C5447] mb-1">
              <span>{isAttention ? 'Temperature (τ)' : 'Gain / Sharpness'}</span>
              <span className="font-bold text-[#141210]">{paramB.toFixed(1)}×</span>
            </div>
            <input
              type="range"
              min={0.4}
              max={2.0}
              step={0.1}
              value={paramB}
              onChange={(e) => setParamB(Number(e.target.value))}
              className="w-full accent-[#E42B1A] cursor-pointer"
            />
          </div>
        </div>

        <div className="md:col-span-7 rounded-lg border border-[#D4CCB9] bg-white p-4">
          <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#6B6254] mb-3">
            Live Output Distribution Response
          </div>
          <div className="h-[118px] flex items-end gap-2.5 px-2">
            {bars.map((pct, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                <span className="font-mono text-[9px] text-[#5C5447]">{pct}%</span>
                <div
                  className="w-full rounded-t-xs transition-all duration-300"
                  style={{
                    height: `${Math.max(8, pct)}%`,
                    backgroundColor: i === 3 ? '#E42B1A' : '#2563EB',
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   3. Interactive Table-to-Chart Benchmark Explorer
   ============================================================================ */
interface BenchmarkRow {
  category: string;
  metric: string;
  baselineLabel: string;
  baselineVal: number;
  paperLabel: string;
  paperVal: number;
  unit: string;
}

function getBenchmarks(paper: ResearchPaperDeconstruction): BenchmarkRow[] {
  switch (paper.id) {
    case 'deepseek-r1':
      return [
        { category: 'Math', metric: 'AIME 2024 (Pass@1)', baselineLabel: 'GPT-4o', baselineVal: 9.3, paperLabel: 'DeepSeek-R1', paperVal: 79.8, unit: '%' },
        { category: 'Math', metric: 'MATH-500', baselineLabel: 'GPT-4o', baselineVal: 74.6, paperLabel: 'DeepSeek-R1', paperVal: 97.3, unit: '%' },
        { category: 'Code', metric: 'Codeforces Percentile', baselineLabel: 'GPT-4o', baselineVal: 23.6, paperLabel: 'DeepSeek-R1', paperVal: 96.3, unit: '%' },
      ];
    case 'flashattention-3':
      return [
        { category: 'Throughput', metric: 'H100 FP16 Compute', baselineLabel: 'FlashAttn-2', baselineVal: 350, paperLabel: 'FlashAttn-3', paperVal: 740, unit: 'TFLOPs/s' },
        { category: 'Throughput', metric: 'H100 Utilization', baselineLabel: 'FlashAttn-2', baselineVal: 35, paperLabel: 'FlashAttn-3', paperVal: 75, unit: '%' },
        { category: 'Throughput', metric: 'H100 FP8 Peak', baselineLabel: 'Baseline FP8', baselineVal: 600, paperLabel: 'FlashAttn-3', paperVal: 1200, unit: 'TFLOPs/s' },
      ];
    case 'deepseek-v2':
    case 'deepseek-v3':
      return [
        { category: 'Efficiency', metric: 'KV Cache Footprint', baselineLabel: 'Standard MHA', baselineVal: 100, paperLabel: 'MLA (Compressed)', paperVal: 6.7, unit: '%' },
        { category: 'Throughput', metric: 'Generation Throughput', baselineLabel: 'DeepSeek 67B', baselineVal: 1.0, paperLabel: 'DeepSeek-V2', paperVal: 5.76, unit: 'x' },
        { category: 'Efficiency', metric: 'Training Cost', baselineLabel: 'Dense 67B', baselineVal: 100, paperLabel: 'DeepSeekMoE', paperVal: 57.5, unit: '%' },
      ];
    case 'tree-of-thoughts':
      return [
        { category: 'Reasoning', metric: 'Game of 24 Success', baselineLabel: 'CoT Prompting', baselineVal: 4, paperLabel: 'Tree of Thoughts', paperVal: 74, unit: '%' },
        { category: 'Reasoning', metric: 'Mini Crosswords Words', baselineLabel: 'CoT Prompting', baselineVal: 16, paperLabel: 'Tree of Thoughts', paperVal: 60, unit: '%' },
      ];
    case 'attention-is-all-you-need':
      return [
        { category: 'Translation', metric: 'WMT14 En→De BLEU', baselineLabel: 'ConvS2S', baselineVal: 25.2, paperLabel: 'Transformer Big', paperVal: 28.4, unit: 'BLEU' },
        { category: 'Translation', metric: 'WMT14 En→Fr BLEU', baselineLabel: 'ConvS2S', baselineVal: 40.5, paperLabel: 'Transformer Big', paperVal: 41.8, unit: 'BLEU' },
      ];
    case 'bitnet-158':
      return [
        { category: 'Efficiency', metric: 'Bits per Weight', baselineLabel: 'FP16 LLM', baselineVal: 16, paperLabel: 'BitNet b1.58', paperVal: 1.58, unit: 'bits' },
        { category: 'Efficiency', metric: 'Latency (Relative)', baselineLabel: 'FP16 LLaMA', baselineVal: 100, paperLabel: 'BitNet b1.58', paperVal: 36, unit: '%' },
      ];
    default:
      return [
        { category: 'Scale', metric: 'Context Window', baselineLabel: 'Llama 2', baselineVal: 4, paperLabel: 'Llama 3', paperVal: 128, unit: 'K' },
        { category: 'Scale', metric: 'Pretraining Tokens', baselineLabel: 'Llama 2', baselineVal: 2.0, paperLabel: 'Llama 3', paperVal: 15.6, unit: 'T' },
      ];
  }
}

export function BenchmarkChartExplorer({ paper }: { paper: ResearchPaperDeconstruction }) {
  const rows = useMemo(() => getBenchmarks(paper), [paper]);
  const categories = useMemo(
    () => ['All', ...Array.from(new Set(rows.map((r) => r.category)))],
    [rows]
  );
  const [filter, setFilter] = useState('All');
  const visible = filter === 'All' ? rows : rows.filter((r) => r.category === filter);

  return (
    <div className="rounded-xl border border-[#CEC5B3] bg-[#F7F3EA] p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-[#D4CCB9]">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#15803D]">
            <BarChart3 size={11} />
            <span>Empirical Benchmark Explorer</span>
          </div>
          <h3 className="font-serif text-lg font-bold text-[#141210]">
            Reported Paper Metrics vs. Baseline
          </h3>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-2.5 py-1 rounded-md font-mono text-[10px] uppercase tracking-wider border transition cursor-pointer ${
                filter === cat
                  ? 'bg-[#141210] text-[#F6F1E6] border-[#141210]'
                  : 'bg-white text-[#5C5447] border-[#CEC5B3]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visible.map((row) => {
          const maxV = Math.max(row.baselineVal, row.paperVal, 0.01);
          const basePct = Math.max(6, Math.round((row.baselineVal / maxV) * 100));
          const paperPct = Math.max(6, Math.round((row.paperVal / maxV) * 100));
          return (
            <div
              key={row.metric}
              className="rounded-lg border border-[#D4CCB9] bg-white p-4 space-y-2.5"
            >
              <div className="font-serif text-[14px] font-bold text-[#141210]">{row.metric}</div>
              <div>
                <div className="flex justify-between font-mono text-[10px] text-[#5C5447] mb-1">
                  <span>{row.baselineLabel}</span>
                  <span>
                    {row.baselineVal} {row.unit}
                  </span>
                </div>
                <div className="h-2.5 rounded-xs bg-[#EFEAE0] overflow-hidden">
                  <div className="h-full bg-[#9CA3AF]" style={{ width: `${basePct}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between font-mono text-[10px] font-bold text-[#141210] mb-1">
                  <span>{row.paperLabel}</span>
                  <span className="text-[#E42B1A]">
                    {row.paperVal} {row.unit}
                  </span>
                </div>
                <div className="h-2.5 rounded-xs bg-[#EFEAE0] overflow-hidden">
                  <div className="h-full bg-[#E42B1A]" style={{ width: `${paperPct}%` }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
   4. Interactive Study Flashcards & 1-Click Cheat-Sheet Download
   ============================================================================ */
export function StudyFlashcards({ paper }: { paper: ResearchPaperDeconstruction }) {
  const cards = useMemo(
    () => [
      {
        q: `What core bottleneck does ${paper.title.split(':')[0]} solve?`,
        a: paper.coreIdea,
      },
      {
        q: 'How does the proposed mechanism work?',
        a: paper.abstractTLDR,
      },
      {
        q: 'What is the headline verified result?',
        a: `${paper.metricBadge} — published by ${paper.authors} (${paper.date}, ${paper.arxivId}).`,
      },
    ],
    [paper]
  );

  const [flipped, setFlipped] = useState<Record<number, boolean>>({});

  const handleDownloadCheatSheet = () => {
    const md = [
      `# ${paper.title}`,
      `**arXiv:** ${paper.arxivId} | **Authors:** ${paper.authors} | **Date:** ${paper.date}`,
      `**Key Metric:** ${paper.metricBadge}`,
      '',
      '## 1. Core Bottleneck & Contribution',
      paper.coreIdea,
      '',
      '## 2. Mechanism Summary',
      paper.abstractTLDR,
      '',
      '## 3. Study Flashcards',
      ...cards.map((c, i) => `**Q${i + 1}:** ${c.q}\n**A:** ${c.a}\n`),
    ].join('\n');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${paper.arxivId.replace(/[^a-zA-Z0-9.-]/g, '_')}-study-sheet.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-xl border border-[#CEC5B3] bg-[#F7F3EA] p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-[#D4CCB9]">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7C3AED]">
            Active Recall &amp; Export
          </div>
          <h3 className="font-serif text-lg font-bold text-[#141210]">
            Interactive Study Flashcards (Click to Flip)
          </h3>
        </div>
        <button
          type="button"
          onClick={handleDownloadCheatSheet}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#141210] hover:bg-[#2C2822] font-mono text-[10px] uppercase tracking-wider text-[#F6F1E6] transition cursor-pointer"
        >
          <Download size={11} />
          <span>Download Cheat-Sheet</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cards.map((c, i) => {
          const isFlipped = !!flipped[i];
          return (
            <button
              key={i}
              type="button"
              onClick={() => setFlipped((prev) => ({ ...prev, [i]: !prev[i] }))}
              className={`text-left rounded-lg border p-5 min-h-[155px] flex flex-col justify-between transition-all cursor-pointer ${
                isFlipped
                  ? 'bg-[#141210] text-[#F6F1E6] border-[#E42B1A]'
                  : 'bg-white text-[#141210] border-[#D4CCB9] hover:border-[#141210]'
              }`}
            >
              <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-wider opacity-75 mb-2">
                <span>{isFlipped ? 'ANSWER' : `CARD 0${i + 1}`}</span>
                <RotateCw size={11} />
              </div>
              <p className="font-serif text-[13.5px] leading-relaxed">
                {isFlipped ? c.a : c.q}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

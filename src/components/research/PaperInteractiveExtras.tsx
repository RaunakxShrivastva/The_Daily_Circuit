import { useMemo, useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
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

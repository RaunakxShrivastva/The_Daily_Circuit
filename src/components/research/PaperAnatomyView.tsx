import { useMemo, useState } from 'react';
import type { ResearchPaperDeconstruction } from '../../data/researchPapers';

/* ============================================================================
   1. MoE / Reasoning / KV-Compression Interactive Lab
      (DeepSeek-R1, DeepSeek-V3, DeepSeek-V2)
   ============================================================================ */
function MoeReasoningLab({ paper }: { paper: ResearchPaperDeconstruction }) {
  const isR1 = paper.id === 'deepseek-r1';
  const [activeK, setActiveK] = useState(isR1 ? 4 : 2);
  const [tokenIdx, setTokenIdx] = useState(0);
  const tokens = isR1
    ? ['Problem', 'Plan', 'Verify', 'Backtrack', 'Answer']
    : ['The', 'model', 'routes', 'sparse', 'tokens'];
  const experts = Array.from({ length: 16 }, (_, i) => i);

  // Deterministic pseudo-routing per token
  const routedExperts = useMemo(() => {
    const picked = new Set<number>();
    for (let i = 0; i < activeK; i++) {
      picked.add((tokenIdx * 5 + i * 3 + 1) % 16);
    }
    return picked;
  }, [activeK, tokenIdx]);

  const activePct = Math.round((activeK / 16) * 100);
  const savedPct = 100 - activePct;

  return (
    <div className="rounded-lg border border-[#CEC5B3] bg-[#FAF7F0] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-5 border-b border-[#D4CCB9]">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E42B1A]">
            {isR1 ? 'RL Reasoning & Self-Verification Lab' : 'Sparse MoE & Latent Attention Lab'}
          </div>
          <h3 className="font-serif text-lg font-bold text-[#141210]">
            {isR1
              ? 'Emergent Reasoning Token & Expert Activation'
              : 'Interactive Top-k Expert Routing Matrix'}
          </h3>
        </div>
        <div className="font-mono text-[11px] px-3 py-1 rounded-md bg-[#141210] text-[#F6F1E6]">
          {activePct}% Active · {savedPct}% Compute Saved
        </div>
      </div>

      {/* Token Selector */}
      <div className="mb-5">
        <div className="font-mono text-[10px] uppercase tracking-wider text-[#5C5447] mb-2">
          1. Select {isR1 ? 'Reasoning Step' : 'Input Token'} to Trace:
        </div>
        <div className="flex flex-wrap gap-2">
          {tokens.map((tok, i) => (
            <button
              key={tok}
              type="button"
              onClick={() => setTokenIdx(i)}
              className={`px-3.5 py-1.5 rounded-md font-mono text-[11px] border transition cursor-pointer ${
                tokenIdx === i
                  ? 'bg-[#E42B1A] text-white border-[#E42B1A]'
                  : 'bg-white text-[#141210] border-[#CEC5B3] hover:border-[#141210]'
              }`}
            >
              {tok}
            </button>
          ))}
        </div>
      </div>

      {/* 16-Expert Grid */}
      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5 mb-5">
        {experts.map((id) => {
          const isActive = routedExperts.has(id);
          return (
            <div
              key={id}
              className={`rounded-md border p-2.5 text-center transition-all duration-300 ${
                isActive
                  ? 'bg-[#141210] text-[#F6F1E6] border-[#E42B1A] scale-[1.03] shadow-md'
                  : 'bg-white/70 text-[#8A7F6D] border-[#DDD5C5] opacity-60'
              }`}
            >
              <div className="font-mono text-[9px] uppercase tracking-wider">
                EXP {String(id + 1).padStart(2, '0')}
              </div>
              <div
                className={`mt-1.5 mx-auto w-2.5 h-2.5 rounded-full ${
                  isActive ? 'bg-[#E42B1A] animate-pulse' : 'bg-[#D4CCB9]'
                }`}
              />
            </div>
          );
        })}
      </div>

      {/* Top-k Slider */}
      <div className="rounded-md border border-[#D4CCB9] bg-white p-4">
        <div className="flex justify-between font-mono text-[10.5px] text-[#5C5447] mb-1.5">
          <span>Active Experts per Token (Top-k = {activeK})</span>
          <span className="font-bold text-[#141210]">
            {activeK} of 16 experts fired
          </span>
        </div>
        <input
          type="range"
          min={1}
          max={8}
          step={1}
          value={activeK}
          onChange={(e) => setActiveK(Number(e.target.value))}
          className="w-full accent-[#E42B1A] cursor-pointer"
        />
        <p className="font-serif text-[12.5px] text-[#4A4338] mt-2">
          Instead of activating all parameters for every token, the router dispatches{' '}
          <strong>&ldquo;{tokens[tokenIdx]}&rdquo;</strong> to only {activeK} specialized experts,
          preserving capacity while slashing per-token FLOPs.
        </p>
      </div>
    </div>
  );
}

/* ============================================================================
   2. GPU HBM <-> SRAM Async Kernel Lab (FlashAttention-3)
   ============================================================================ */
function GpuKernelLab() {
  const [precision, setPrecision] = useState<'FP16' | 'FP8'>('FP8');
  const [overlap, setOverlap] = useState(true);

  const tflops = precision === 'FP8' ? (overlap ? 1200 : 740) : overlap ? 740 : 410;
  const utilization = precision === 'FP8' ? (overlap ? 84 : 52) : overlap ? 75 : 35;

  return (
    <div className="rounded-lg border border-[#CEC5B3] bg-[#FAF7F0] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-5 border-b border-[#D4CCB9]">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E42B1A]">
            Hopper H100 Warp-Specialization Simulator
          </div>
          <h3 className="font-serif text-lg font-bold text-[#141210]">
            Async TMA Data Movement &amp; Tensor Core Pipeline
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {(['FP16', 'FP8'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPrecision(p)}
              className={`px-3 py-1 rounded-md font-mono text-[10.5px] border transition cursor-pointer ${
                precision === p
                  ? 'bg-[#141210] text-[#F6F1E6] border-[#141210]'
                  : 'bg-white text-[#5C5447] border-[#CEC5B3]'
              }`}
            >
              {p}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setOverlap((v) => !v)}
            className={`px-3 py-1 rounded-md font-mono text-[10.5px] border transition cursor-pointer ${
              overlap
                ? 'bg-[#E42B1A] text-white border-[#E42B1A]'
                : 'bg-white text-[#5C5447] border-[#CEC5B3]'
            }`}
          >
            {overlap ? 'Async Overlap: ON' : 'Async Overlap: OFF'}
          </button>
        </div>
      </div>

      {/* Visual HBM -> SRAM -> Tensor Core Diagram */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
        <div className="rounded-md border border-[#CEC5B3] bg-white p-4">
          <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#2563EB]">
            Slow Global Memory
          </div>
          <div className="font-serif text-base font-bold text-[#141210] mt-0.5">HBM3 (80 GB)</div>
          <div className="mt-3 h-2.5 rounded-xs bg-[#E7E1D4] overflow-hidden">
            <div className="h-full bg-[#2563EB] transition-all duration-500" style={{ width: '38%' }} />
          </div>
          <div className="font-mono text-[10px] text-[#6B6254] mt-1.5">3.35 TB/s Bandwidth</div>
        </div>

        <div className="rounded-md border border-[#E42B1A] bg-[#141210] text-[#F6F1E6] p-4">
          <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#F59E0B]">
            On-Chip Shared SRAM
          </div>
          <div className="font-serif text-base font-bold mt-0.5">
            TMA Tile Buffer ({precision})
          </div>
          <div className="mt-3 h-2.5 rounded-xs bg-white/15 overflow-hidden">
            <div
              className="h-full bg-[#E42B1A] transition-all duration-500"
              style={{ width: `${utilization}%` }}
            />
          </div>
          <div className="font-mono text-[10px] text-[#D6CFC2] mt-1.5">
            {overlap ? 'Zero-stall ping-pong buffering' : 'Serial wait on memory'}
          </div>
        </div>

        <div className="rounded-md border border-[#CEC5B3] bg-white p-4">
          <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#15803D]">
            Measured Compute Output
          </div>
          <div className="font-serif text-2xl font-bold text-[#141210] mt-0.5">
            {tflops} TFLOPs/s
          </div>
          <div className="mt-2 font-mono text-[10.5px] font-bold text-[#15803D]">
            {utilization}% H100 Utilization
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   3. Multi-Head Self-Attention Q·K·V Matrix Explorer
      (Attention Is All You Need, Llama 3)
   ============================================================================ */
function AttentionMatrixLab({ paper }: { paper: ResearchPaperDeconstruction }) {
  const words = ['The', 'neural', 'circuit', 'attends', 'to', 'context'];
  const [selectedRow, setSelectedRow] = useState(3);
  const [head, setHead] = useState(0);

  const weights = useMemo(() => {
    return words.map((_, col) => {
      const raw = Math.exp(-Math.abs(selectedRow - col) * (0.45 + head * 0.2));
      return raw;
    });
  }, [selectedRow, head]);
  const sum = weights.reduce((a, b) => a + b, 0);
  const probs = weights.map((w) => w / sum);

  return (
    <div className="rounded-lg border border-[#CEC5B3] bg-[#FAF7F0] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-5 border-b border-[#D4CCB9]">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E42B1A]">
            Self-Attention &amp; Context Window Explorer
          </div>
          <h3 className="font-serif text-lg font-bold text-[#141210]">
            Interactive Query–Key Attention Weights ({paper.arxivId})
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setHead(h)}
              className={`px-2.5 py-1 rounded-md font-mono text-[10px] border transition cursor-pointer ${
                head === h
                  ? 'bg-[#141210] text-[#F6F1E6] border-[#141210]'
                  : 'bg-white text-[#5C5447] border-[#CEC5B3]'
              }`}
            >
              Head {h + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#5C5447] mb-2">
            Click a Query Token:
          </div>
          <div className="flex flex-wrap gap-2 mb-4">
            {words.map((w, i) => (
              <button
                key={w}
                type="button"
                onClick={() => setSelectedRow(i)}
                className={`px-3 py-1.5 rounded-md font-mono text-[11px] border transition cursor-pointer ${
                  selectedRow === i
                    ? 'bg-[#E42B1A] text-white border-[#E42B1A]'
                    : 'bg-white text-[#141210] border-[#CEC5B3]'
                }`}
              >
                {w}
              </button>
            ))}
          </div>
          <p className="font-serif text-[13px] text-[#2C2822] leading-relaxed">
            Token <strong>&ldquo;{words[selectedRow]}&rdquo;</strong> computes dot-products
            against all Key tokens simultaneously in O(1) sequential steps, dynamically weighting
            relevant context.
          </p>
        </div>

        <div className="space-y-2 rounded-md border border-[#D4CCB9] bg-white p-4">
          {words.map((w, i) => {
            const pct = Math.round(probs[i] * 100);
            return (
              <div key={w} className="flex items-center gap-3">
                <span className="w-16 font-mono text-[11px] text-[#141210]">{w}</span>
                <div className="flex-1 h-3 rounded-xs bg-[#EFEAE0] overflow-hidden">
                  <div
                    className="h-full bg-[#E42B1A] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-10 text-right font-mono text-[10.5px] font-bold text-[#141210]">
                  {pct}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   4. 1.58-Bit Ternary Weight Matrix Visualizer (BitNet b1.58)
   ============================================================================ */
function TernaryBitNetLab() {
  const [mode, setMode] = useState<'FP16' | '1.58-bit'>('1.58-bit');
  const ternaryGrid = [1, 0, -1, 1, 0, 0, -1, 1, -1, 1, 0, -1, 0, 1, -1, 0];

  return (
    <div className="rounded-lg border border-[#CEC5B3] bg-[#FAF7F0] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-5 border-b border-[#D4CCB9]">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E42B1A]">
            Ternary Weight Quantization Lab
          </div>
          <h3 className="font-serif text-lg font-bold text-[#141210]">
            FP16 Multiply-Accumulate vs 1.58-Bit Addition-Only Matrix
          </h3>
        </div>
        <div className="flex gap-1.5">
          {(['FP16', '1.58-bit'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`px-3 py-1 rounded-md font-mono text-[10.5px] border transition cursor-pointer ${
                mode === m
                  ? 'bg-[#141210] text-[#F6F1E6] border-[#141210]'
                  : 'bg-white text-[#5C5447] border-[#CEC5B3]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
        <div className="grid grid-cols-4 gap-2">
          {ternaryGrid.map((val, idx) => {
            const label =
              mode === '1.58-bit'
                ? val > 0
                  ? '+1'
                  : val < 0
                    ? '-1'
                    : '0'
                : (val * 0.42 + (idx % 3) * 0.17).toFixed(2);
            return (
              <div
                key={idx}
                className={`rounded-md border p-2.5 text-center font-mono text-[12px] font-bold transition ${
                  mode === '1.58-bit' && val === 0
                    ? 'bg-[#EFEAE0] text-[#8A7F6D] border-[#D4CCB9]'
                    : mode === '1.58-bit' && val === 1
                      ? 'bg-[#141210] text-[#F6F1E6] border-[#141210]'
                      : mode === '1.58-bit'
                        ? 'bg-[#E42B1A] text-white border-[#E42B1A]'
                        : 'bg-white text-[#141210] border-[#CEC5B3]'
                }`}
              >
                {label}
              </div>
            );
          })}
        </div>

        <div className="rounded-md border border-[#D4CCB9] bg-white p-4 space-y-2.5">
          <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#5C5447]">
            Hardware Impact ({mode})
          </div>
          <div className="font-serif text-xl font-bold text-[#141210]">
            {mode === '1.58-bit' ? 'Zero Floating-Point Multiplications' : 'Full FP16 Matrix Multiplies'}
          </div>
          <p className="font-serif text-[13px] text-[#2C2822] leading-relaxed">
            {mode === '1.58-bit'
              ? 'Weights restricted to {-1, 0, +1} replace expensive FP16 multiplications with pure integer additions and skip 0s completely.'
              : 'Every weight requires 16-bit storage and full floating-point MAC units across memory buses.'}
          </p>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   5. Tree-of-Thoughts Search Explorer
   ============================================================================ */
function TreeOfThoughtsLab() {
  const [selectedBranch, setSelectedBranch] = useState(1);
  const branches = [
    { id: 0, label: 'Thought Path A', score: '0.28 · Pruned', detail: 'Dead-end algebraic assumption — backtracked early.' },
    { id: 1, label: 'Thought Path B', score: '0.94 · Selected', detail: 'Self-evaluated as highest-value intermediate state; expanded to solution.' },
    { id: 2, label: 'Thought Path C', score: '0.51 · Deferred', detail: 'Partial progress kept in BFS frontier queue.' },
  ];

  return (
    <div className="rounded-lg border border-[#CEC5B3] bg-[#FAF7F0] p-5 sm:p-6">
      <div className="pb-3 mb-5 border-b border-[#D4CCB9]">
        <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E42B1A]">
          Deliberate Lookahead &amp; Backtracking
        </div>
        <h3 className="font-serif text-lg font-bold text-[#141210]">
          Interactive Thought-Tree Search Explorer
        </h3>
      </div>

      <div className="flex flex-col items-center gap-4">
        <div className="px-4 py-2 rounded-md bg-[#141210] text-[#F6F1E6] font-mono text-[11px]">
          ROOT PROMPT STATE
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
          {branches.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setSelectedBranch(b.id)}
              className={`text-left rounded-md border p-4 transition cursor-pointer ${
                selectedBranch === b.id
                  ? 'bg-[#141210] text-[#F6F1E6] border-[#E42B1A]'
                  : 'bg-white text-[#141210] border-[#CEC5B3] hover:border-[#141210]'
              }`}
            >
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#E42B1A]">
                {b.score}
              </div>
              <div className="font-serif text-base font-bold mt-1">{b.label}</div>
              <p
                className={`font-serif text-[12.5px] mt-1.5 ${
                  selectedBranch === b.id ? 'text-[#D6CFC2]' : 'text-[#4A4338]'
                }`}
              >
                {b.detail}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   Main PaperAnatomyView: Selects bespoke interactive lab + editorial anatomy
   ============================================================================ */
export function PaperAnatomyView({ paper }: { paper: ResearchPaperDeconstruction }) {
  const renderInteractiveLab = () => {
    switch (paper.id) {
      case 'deepseek-r1':
      case 'deepseek-v3':
      case 'deepseek-v2':
        return <MoeReasoningLab paper={paper} />;
      case 'flashattention-3':
        return <GpuKernelLab />;
      case 'bitnet-158':
        return <TernaryBitNetLab />;
      case 'tree-of-thoughts':
        return <TreeOfThoughtsLab />;
      case 'attention-is-all-you-need':
      case 'llama-3-herd':
      default:
        return <AttentionMatrixLab paper={paper} />;
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Bespoke Interactive Mechanism Lab */}
      {renderInteractiveLab()}

      {/* 2. Crisp 3-Column Archival Paper Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-lg border border-[#CEC5B3] bg-[#F7F3EA] p-5">
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7A6F5D] mb-2">
            01 · Core Contribution
          </div>
          <p className="font-serif text-[14px] leading-relaxed text-[#141210]">{paper.coreIdea}</p>
        </div>

        <div className="rounded-lg border border-[#CEC5B3] bg-[#F7F3EA] p-5">
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E42B1A] mb-2">
            02 · Technical Abstract
          </div>
          <p className="font-serif text-[13.5px] leading-relaxed text-[#141210]">
            {paper.abstractTLDR}
          </p>
        </div>

        <div className="rounded-lg border border-[#CEC5B3] bg-[#F7F3EA] p-5 flex flex-col justify-between">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#15803D] mb-2">
              03 · Verified Record
            </div>
            <div className="font-serif text-xl font-bold text-[#141210] mb-1">
              {paper.metricBadge}
            </div>
            <p className="font-mono text-[11px] text-[#5C5447]">
              {paper.authors} · {paper.date}
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#D4CCB9] font-mono text-[10px] uppercase tracking-wider text-[#5C5447]">
            Source: {paper.arxivId}
          </div>
        </div>
      </div>
    </div>
  );
}

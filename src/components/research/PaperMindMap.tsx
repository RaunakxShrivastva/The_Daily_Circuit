import { useEffect, useMemo, useState } from 'react';
import { Play, Pause, RotateCcw, Sparkles } from 'lucide-react';
import type { ResearchPaperDeconstruction } from '../../data/researchPapers';

interface MindNode {
  id: string;
  parentId: string | null;
  branch: 'hub' | 'problem' | 'mechanism' | 'architecture' | 'impact';
  kicker: string;
  label: string;
  detail: string;
  stat?: string;
  x: number;
  y: number;
}

const BRANCH_META: Record<
  MindNode['branch'],
  { color: string; bg: string; border: string; label: string }
> = {
  hub: { color: '#141210', bg: '#141210', border: '#E42B1A', label: 'Core Thesis' },
  problem: { color: '#D97706', bg: '#FFFBEB', border: '#D97706', label: 'Bottleneck' },
  mechanism: { color: '#E42B1A', bg: '#FEF2F2', border: '#E42B1A', label: 'Mechanism' },
  architecture: { color: '#2563EB', bg: '#EFF6FF', border: '#2563EB', label: 'Architecture' },
  impact: { color: '#15803D', bg: '#F0FDF4', border: '#15803D', label: 'Impact' },
};

function buildPaperMindMap(paper: ResearchPaperDeconstruction): MindNode[] {
  const byId: Record<string, Partial<Record<string, { label: string; detail: string; stat?: string }>>> = {
    'deepseek-r1': {
      p1: { label: 'Human SFT Ceiling', detail: 'Imitation learning on human-annotated CoT limits reasoning to human demonstration quality.', stat: 'SFT Bound' },
      m1: { label: 'Pure RL (GRPO)', detail: 'Group Relative Policy Optimization scores rollouts against verifiable math/code rewards without a critic model.', stat: 'Zero Critic' },
      m2: { label: 'Emergent Reflection', detail: 'Model spontaneously discovers self-verification, backtracking, and "aha moments" during RL.', stat: 'Emergent CoT' },
      a1: { label: 'Cold-Start + RL', detail: 'Small high-quality cold-start set stabilizes readability before large-scale RL refinement.', stat: '2-Stage RL' },
      a2: { label: 'Distillation Pipeline', detail: '800K curated reasoning samples distill R1 capability into dense 1.5B–70B models.', stat: '1.5B–70B' },
      i1: { label: 'Frontier STEM Parity', detail: 'Matches OpenAI-o1-1217 on AIME 2024 (79.8%) and MATH-500 (97.3%).', stat: '97.3% MATH' },
    },
    'deepseek-v3': {
      p1: { label: 'MoE Routing Collapse', detail: 'Traditional auxiliary losses hurt model quality while trying to balance expert load.', stat: 'Aux-Loss Drag' },
      m1: { label: 'Aux-Loss-Free Bias', detail: 'Dynamically adjusts per-expert bias terms without adding gradient interference.', stat: 'Zero Penalty' },
      m2: { label: 'Multi-Token Predict', detail: 'Predicts multiple future tokens per step, densifying training signal and enabling speculative decode.', stat: 'MTP Objective' },
      a1: { label: '671B / 37B MoE', detail: 'Only 37B active parameters fire per token out of 671B total weights.', stat: '5.5% Active' },
      a2: { label: 'FP8 Mixed Precision', detail: 'Fine-grained tile/block FP8 GEMM training cuts memory and boosts tensor throughput.', stat: '2.788M H800h' },
      i1: { label: 'Zero Loss Spikes', detail: 'Trained across 14.8T tokens with zero irrecoverable spikes or rollbacks.', stat: '14.8T Tokens' },
    },
    'flashattention-3': {
      p1: { label: 'Hopper Idle Stalls', detail: 'FlashAttention-2 reaches only 35% H100 utilization because Tensor Cores wait on HBM reads.', stat: '35% Util' },
      m1: { label: 'Warp Specialization', detail: 'Dedicated producer warps run TMA async memory loads while consumer warps compute GEMM.', stat: 'Async TMA' },
      m2: { label: 'Ping-Pong Buffering', detail: 'Alternates two shared-memory tile buffers so Softmax and Matmul overlap completely.', stat: 'Zero Stall' },
      a1: { label: 'Interleaved Softmax', detail: 'Overlaps exponential/rescaling on CUDA cores with Tensor Core WGMMA.', stat: 'WGMMA' },
      a2: { label: 'FP8 Incoherent Proc', detail: 'Hadamard transform spreads outliers before block quantization to cut FP8 error 2.6x.', stat: '2.6x Less Err' },
      i1: { label: '1.2 PFLOPs/s Peak', detail: 'Reaches 75% H100 utilization in FP16 (740 TFLOPs/s) and 1.2 PFLOPs/s in FP8.', stat: '1.5–2.0x Fast' },
    },
    'tree-of-thoughts': {
      p1: { label: 'Left-to-Right Trap', detail: 'Standard autoregressive CoT cannot look ahead or recover from an early wrong token.', stat: 'No Backtrack' },
      m1: { label: 'Thought Units', detail: 'Decomposes problems into coherent intermediate text steps ("thoughts") instead of raw tokens.', stat: 'Coherent Steps' },
      m2: { label: 'Self-Evaluation', detail: 'Prompts the LM itself to score candidate branches (sure / maybe / impossible).', stat: 'LM Value Fn' },
      a1: { label: 'BFS / DFS Search', detail: 'Maintains a frontier of promising thought states with lookahead and backtracking.', stat: 'Tree Search' },
      a2: { label: 'Branch Pruning', detail: 'Drops low-value paths early, focusing compute only on viable reasoning chains.', stat: 'Pruned Space' },
      i1: { label: '74% Game of 24', detail: 'Jumps from 4% with Chain-of-Thought to 74% success rate on Game of 24.', stat: '4% → 74%' },
    },
    'attention-is-all-you-need': {
      p1: { label: 'Sequential RNN Wall', detail: 'Recurrent networks process tokens sequentially (t-1 -> t), blocking GPU parallelization.', stat: 'O(N) Steps' },
      m1: { label: 'Scaled Dot-Product', detail: 'Computes Softmax(QK^T / sqrt(d_k))V across all token pairs in a single matrix op.', stat: 'O(1) Path' },
      m2: { label: 'Multi-Head Subspaces', detail: 'Projects Q, K, V into h parallel heads so the model attends to syntax & semantics at once.', stat: '8 Heads' },
      a1: { label: 'Encoder–Decoder', detail: '6-layer stacked self-attention + position-wise FFN with residual LayerNorm.', stat: '6+6 Layers' },
      a2: { label: 'Sinusoidal PosEnc', detail: 'Injects sequence order via sin/cos frequencies without any recurrence.', stat: 'Zero RNN' },
      i1: { label: '28.4 / 41.8 BLEU', detail: 'New WMT14 En-De and En-Fr SOTA trained in just 3.5 days on 8 P100 GPUs.', stat: '3.5d Train' },
    },
    'bitnet-158': {
      p1: { label: 'FP16 Memory & MACs', detail: '16-bit weights consume huge VRAM and require expensive floating-point multipliers.', stat: '16-bit Cost' },
      m1: { label: 'Ternary {-1, 0, +1}', detail: 'Every weight takes one of three values (~1.58 bits = log2(3)), trained from scratch.', stat: '1.58 Bits' },
      m2: { label: 'Add-Only Matmul', detail: 'Eliminates floating-point multiplication completely—only integer add/subtract remains.', stat: '0 Multiplies' },
      a1: { label: 'AbsMean Quantizer', detail: 'Scales weights by average absolute value before rounding to {-1, 0, +1}.', stat: 'AbsMean' },
      a2: { label: 'Natural Sparsity', detail: 'Zero weights act as built-in feature filtering, skipping computation.', stat: '0-Skip' },
      i1: { label: 'FP16 Perplexity Parity', detail: 'Matches FP16 LLaMA quality from 3B+ scale while slashing energy & latency.', stat: 'FP16 Parity' },
    },
  };

  const spec = byId[paper.id] || {};
  const shortTitle = paper.title.split(':')[0].slice(0, 26);

  return [
    {
      id: 'hub',
      parentId: null,
      branch: 'hub',
      kicker: paper.arxivId,
      label: shortTitle,
      detail: paper.abstractTLDR,
      stat: paper.metricBadge,
      x: 450,
      y: 260,
    },
    // Branch 1: Problem (Top Left)
    {
      id: 'problem',
      parentId: 'hub',
      branch: 'problem',
      kicker: '01 · BOTTLENECK',
      label: 'Prior Limitation',
      detail: paper.coreIdea,
      x: 205,
      y: 120,
    },
    {
      id: 'p1',
      parentId: 'problem',
      branch: 'problem',
      kicker: 'ROOT CAUSE',
      label: spec.p1?.label || 'Scaling Constraint',
      detail: spec.p1?.detail || paper.coreIdea,
      stat: spec.p1?.stat,
      x: 75,
      y: 72,
    },
    // Branch 2: Mechanism (Top Right)
    {
      id: 'mechanism',
      parentId: 'hub',
      branch: 'mechanism',
      kicker: '02 · MECHANISM',
      label: 'Core Innovation',
      detail: paper.abstractTLDR,
      x: 695,
      y: 120,
    },
    {
      id: 'm1',
      parentId: 'mechanism',
      branch: 'mechanism',
      kicker: 'KEY TECHNIQUE',
      label: spec.m1?.label || 'Primary Method',
      detail: spec.m1?.detail || paper.coreIdea,
      stat: spec.m1?.stat,
      x: 825,
      y: 66,
    },
    {
      id: 'm2',
      parentId: 'mechanism',
      branch: 'mechanism',
      kicker: 'SYNERGY',
      label: spec.m2?.label || 'Secondary Mechanism',
      detail: spec.m2?.detail || paper.abstractTLDR,
      stat: spec.m2?.stat,
      x: 825,
      y: 162,
    },
    // Branch 3: Architecture (Bottom Left)
    {
      id: 'architecture',
      parentId: 'hub',
      branch: 'architecture',
      kicker: '03 · ARCHITECTURE',
      label: 'System Design',
      detail: `${paper.category} architecture engineered by ${paper.authors}.`,
      x: 205,
      y: 400,
    },
    {
      id: 'a1',
      parentId: 'architecture',
      branch: 'architecture',
      kicker: 'STRUCTURE',
      label: spec.a1?.label || 'Core Module',
      detail: spec.a1?.detail || paper.coreIdea,
      stat: spec.a1?.stat,
      x: 75,
      y: 356,
    },
    {
      id: 'a2',
      parentId: 'architecture',
      branch: 'architecture',
      kicker: 'EXECUTION',
      label: spec.a2?.label || 'Precision / Scale',
      detail: spec.a2?.detail || paper.abstractTLDR,
      stat: spec.a2?.stat,
      x: 75,
      y: 452,
    },
    // Branch 4: Impact (Bottom Right)
    {
      id: 'impact',
      parentId: 'hub',
      branch: 'impact',
      kicker: '04 · IMPACT',
      label: 'Measured Results',
      detail: `${paper.metricBadge} — verified in ${paper.arxivId} (${paper.date}).`,
      stat: paper.metricBadge,
      x: 695,
      y: 400,
    },
    {
      id: 'i1',
      parentId: 'impact',
      branch: 'impact',
      kicker: 'BENCHMARK',
      label: spec.i1?.label || paper.metricBadge.split('·')[0].trim(),
      detail: spec.i1?.detail || paper.abstractTLDR,
      stat: spec.i1?.stat || paper.date,
      x: 825,
      y: 432,
    },
  ];
}

export function PaperMindMap({ paper }: { paper: ResearchPaperDeconstruction }) {
  const nodes = useMemo(() => buildPaperMindMap(paper), [paper]);
  const [selectedId, setSelectedId] = useState<string>('hub');
  const [branchFilter, setBranchFilter] = useState<'all' | MindNode['branch']>('all');
  const [tourPlaying, setTourPlaying] = useState(false);
  const [zoom, setZoom] = useState<1 | 1.2>(1);

  const tourOrder = ['hub', 'problem', 'p1', 'mechanism', 'm1', 'm2', 'architecture', 'a1', 'a2', 'impact', 'i1'];

  useEffect(() => {
    setSelectedId('hub');
    setTourPlaying(false);
    setBranchFilter('all');
  }, [paper.id]);

  useEffect(() => {
    if (!tourPlaying) return;
    const timer = window.setInterval(() => {
      setSelectedId((curr) => {
        const idx = tourOrder.indexOf(curr);
        return tourOrder[(idx + 1) % tourOrder.length];
      });
    }, 2400);
    return () => window.clearInterval(timer);
  }, [tourPlaying]);

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const selectedNode = nodeMap.get(selectedId) || nodes[0];

  // Ancestor chain for highlighting path from hub -> selectedNode
  const activeChain = useMemo(() => {
    const chain = new Set<string>();
    let curr: MindNode | undefined = selectedNode;
    while (curr) {
      chain.add(curr.id);
      curr = curr.parentId ? nodeMap.get(curr.parentId) : undefined;
    }
    return chain;
  }, [selectedNode, nodeMap]);

  return (
    <div className="rounded-lg border border-[#CEC5B3] bg-[#F7F3EA] p-4 sm:p-6">
      {/* Header + Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-[#D4CCB9]">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#E42B1A]">
            <Sparkles size={11} />
            <span>Interactive Research Mind-Map</span>
          </div>
          <h3 className="font-serif text-xl font-bold text-[#141210]">
            Concept &amp; Mechanism Graph ({paper.arxivId})
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Guided Walkthrough Toggle */}
          <button
            type="button"
            onClick={() => setTourPlaying((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-mono text-[10.5px] uppercase tracking-wider border transition cursor-pointer ${
              tourPlaying
                ? 'bg-[#E42B1A] text-white border-[#E42B1A]'
                : 'bg-[#141210] text-[#F6F1E6] border-[#141210] hover:bg-[#2C2822]'
            }`}
          >
            {tourPlaying ? <Pause size={11} /> : <Play size={11} />}
            <span>{tourPlaying ? 'Pause Tour' : 'Guided Tour'}</span>
          </button>

          {/* Branch Filters */}
          {(['all', 'problem', 'mechanism', 'architecture', 'impact'] as const).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => {
                setBranchFilter(b);
                if (b !== 'all') setSelectedId(b);
              }}
              className={`px-2.5 py-1.5 rounded-md font-mono text-[10px] uppercase tracking-wider border transition cursor-pointer ${
                branchFilter === b
                  ? 'bg-[#141210] text-[#F6F1E6] border-[#141210]'
                  : 'bg-white text-[#5C5447] border-[#CEC5B3] hover:border-[#141210]'
              }`}
            >
              {b === 'all' ? 'All' : BRANCH_META[b].label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setZoom((z) => (z === 1 ? 1.2 : 1))}
            className="px-2.5 py-1.5 rounded-md bg-white hover:bg-[#E7E1D4] border border-[#CEC5B3] font-mono text-[10px] uppercase tracking-wider text-[#141210] transition cursor-pointer"
          >
            {zoom === 1 ? 'Zoom +' : 'Zoom 1x'}
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedId('hub');
              setBranchFilter('all');
              setTourPlaying(false);
              setZoom(1);
            }}
            aria-label="Reset mind map"
            className="p-1.5 rounded-md bg-white hover:bg-[#E7E1D4] border border-[#CEC5B3] text-[#141210] transition cursor-pointer"
          >
            <RotateCcw size={12} />
          </button>
        </div>
      </div>

      {/* Main Split: Interactive SVG Mind-Map + Live Node Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-8 rounded-lg border border-[#D4CCB9] bg-[#FAF7F0] overflow-auto">
          <svg
            viewBox="0 0 900 520"
            className="w-full h-auto min-w-[660px] transition-transform duration-300 origin-center select-none"
            style={{ transform: `scale(${zoom})` }}
          >
            <defs>
              <pattern id="mmGrid" width="26" height="26" patternUnits="userSpaceOnUse">
                <path
                  d="M 26 0 L 0 0 0 26"
                  fill="none"
                  stroke="rgba(180, 168, 148, 0.22)"
                  strokeWidth="0.7"
                />
              </pattern>
            </defs>
            <rect width="900" height="520" fill="url(#mmGrid)" />

            {/* Curved Bezier Connections + Animated Traveling Pulses */}
            {nodes.map((node) => {
              if (!node.parentId) return null;
              const parent = nodeMap.get(node.parentId);
              if (!parent) return null;

              const isBranchVisible = branchFilter === 'all' || node.branch === branchFilter;
              const isLit = activeChain.has(node.id) && activeChain.has(parent.id);
              const meta = BRANCH_META[node.branch];
              const midX = (parent.x + node.x) / 2;
              const d = `M ${parent.x} ${parent.y} C ${midX} ${parent.y}, ${midX} ${node.y}, ${node.x} ${node.y}`;

              return (
                <g key={`edge-${node.id}`} style={{ opacity: isBranchVisible ? 1 : 0.18 }}>
                  <path
                    d={d}
                    fill="none"
                    stroke={isLit ? meta.color : '#BFB6A6'}
                    strokeWidth={isLit ? 2.6 : 1.4}
                    strokeDasharray={isLit ? undefined : '4 3'}
                  />
                  {isLit && (
                    <circle r="4" fill={meta.color}>
                      <animateMotion dur="1.6s" repeatCount="indefinite" path={d} />
                    </circle>
                  )}
                </g>
              );
            })}

            {/* Interactive Nodes */}
            {nodes.map((node) => {
              const isHub = node.branch === 'hub';
              const isSelected = node.id === selectedId;
              const isChain = activeChain.has(node.id);
              const isBranchVisible = branchFilter === 'all' || isHub || node.branch === branchFilter;
              const meta = BRANCH_META[node.branch];

              const w = isHub ? 190 : 146;
              const h = isHub ? 78 : 58;
              const x = node.x - w / 2;
              const y = node.y - h / 2;

              return (
                <g
                  key={node.id}
                  className="cursor-pointer"
                  style={{ opacity: isBranchVisible ? (isChain || branchFilter !== 'all' ? 1 : 0.72) : 0.2 }}
                  onClick={() => {
                    setTourPlaying(false);
                    setSelectedId(node.id);
                  }}
                >
                  {isSelected && (
                    <rect
                      x={x - 4}
                      y={y - 4}
                      width={w + 8}
                      height={h + 8}
                      rx={isHub ? 14 : 10}
                      fill="none"
                      stroke={meta.color}
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                    />
                  )}
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height={h}
                    rx={isHub ? 10 : 7}
                    fill={isHub || isSelected ? '#141210' : meta.bg}
                    stroke={isSelected ? meta.color : meta.border}
                    strokeWidth={isSelected ? 2.2 : 1.3}
                  />
                  <text
                    x={node.x}
                    y={y + (isHub ? 23 : 19)}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontFamily="monospace"
                    fontWeight="700"
                    fill={isHub || isSelected ? '#F59E0B' : meta.color}
                  >
                    {node.kicker}
                  </text>
                  <text
                    x={node.x}
                    y={y + (isHub ? 44 : 37)}
                    textAnchor="middle"
                    fontSize={isHub ? '13' : '11'}
                    fontFamily="Georgia, serif"
                    fontWeight="700"
                    fill={isHub || isSelected ? '#F6F1E6' : '#141210'}
                  >
                    {node.label.length > 20 ? node.label.slice(0, 19) + '…' : node.label}
                  </text>
                  {node.stat && (
                    <text
                      x={node.x}
                      y={y + (isHub ? 62 : 50)}
                      textAnchor="middle"
                      fontSize="8.5"
                      fontFamily="monospace"
                      fill={isHub || isSelected ? '#D6CFC2' : '#5C5447'}
                    >
                      {node.stat}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Live Node Inspector Card */}
        <div className="xl:col-span-4 rounded-lg border border-[#D4CCB9] bg-white p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[#E5DFD3]">
              <span
                className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
                style={{ color: BRANCH_META[selectedNode.branch].color }}
              >
                {selectedNode.kicker}
              </span>
              {selectedNode.stat && (
                <span className="font-mono text-[10px] px-2 py-0.5 rounded-xs bg-[#EFEAE0] text-[#141210] font-semibold">
                  {selectedNode.stat}
                </span>
              )}
            </div>

            <h4 className="font-serif text-xl font-bold text-[#141210] mb-2.5">
              {selectedNode.label}
            </h4>
            <p className="font-serif text-[14px] leading-relaxed text-[#2C2822]">
              {selectedNode.detail}
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-[#E5DFD3] space-y-2">
            <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#6B6254]">
              Walkthrough Sequence
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['hub', 'problem', 'mechanism', 'architecture', 'impact'].map((id) => {
                const n = nodeMap.get(id);
                if (!n) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setTourPlaying(false);
                      setSelectedId(id);
                    }}
                    className={`px-2 py-1 rounded-[4px] font-mono text-[9.5px] uppercase border transition cursor-pointer ${
                      selectedId === id || activeChain.has(id)
                        ? 'bg-[#141210] text-[#F6F1E6] border-[#141210]'
                        : 'bg-[#FAF7F0] text-[#5C5447] border-[#D4CCB9]'
                    }`}
                  >
                    {BRANCH_META[n.branch].label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

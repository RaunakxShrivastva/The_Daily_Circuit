export interface ResearchPaperDeconstruction {
  id: string;
  arxivId: string;
  title: string;
  authors: string;
  date: string;
  coreIdea: string;
  metricBadge: string;
  status: "verified" | "trending" | "breakthrough";
  abstractTLDR: string;
  physicalMachineName: string;
  physicalMachineSubtitle: string;
  specRows: { label: string; value: string; hint?: string }[];
  breakdownLayers: {
    title: string;
    description: string;
    mechanismRole: string;
    deltaNote: string;
  }[];
  interactiveControls: {
    id: string;
    label: string;
    min: number;
    max: number;
    step: number;
    defaultVal: number;
    unit: string;
  }[];
}

export const RESEARCH_PAPERS: ResearchPaperDeconstruction[] = [
  {
    id: "beam-moe",
    arxivId: "arXiv:2611.26350",
    title: "Beam MoE: 501B Sparse Parameters with Lookahead Top-k Routing",
    authors: "Reflection AI & Deep Systems Lab",
    date: "Nov 2026",
    coreIdea: "Predicts & prefetches next-layer expert weights across PCIe bus 12ms before forward execution.",
    metricBadge: "-62% FLOPs · 3.4x Token Latency",
    status: "breakthrough",
    abstractTLDR: "Traditional MoE models bottleneck on memory bandwidth because GPUs wait for weights to load from host RAM. Beam MoE introduces an asynchronous speculative gate router that acts like a pneumatic railway switch: it routes tokens and prefetches only 23.4B active weights just-in-time.",
    physicalMachineName: "Pneumatic 4-Way Token Railway Switch & Valve Gasket",
    physicalMachineSubtitle: "Isometric Deconstructed Hardware Model (Simulating Sparse Routing)",
    specRows: [
      { label: "Total Parameters", value: "501 Billion" },
      { label: "Active per Pass", value: "23.4 Billion (4.67%)" },
      { label: "Lookahead Window", value: "12 ms Pre-Dispatch" },
      { label: "Memory Bandwidth", value: "820 GB/s Needed" },
    ],
    breakdownLayers: [
      {
        title: "Layer 1: The Linear Gating Piston",
        description: "Evaluates incoming token embeddings against 64 expert weights with an ultra-lightweight linear layer.",
        mechanismRole: "Intake Manifold & Token Sieve",
        deltaNote: "Sub-0.4ms gate compute",
      },
      {
        title: "Layer 2: Top-k Expert Pneumatic Diverter",
        description: "Sorts top 4 probabilities and triggers asynchronous DMA PCIe transfer before current block finishes.",
        mechanismRole: "4-Way Pressure Solenoid",
        deltaNote: "Zero PCIe pipeline stalls",
      },
      {
        title: "Layer 3: Softmax Weight Renormalizer",
        description: "Normalizes the remaining top-k expert activations to preserve gradient stability and mathematical equivalence.",
        mechanismRole: "Hydraulic Balance Needle",
        deltaNote: "Identical loss curve to dense pretraining",
      },
    ],
    interactiveControls: [
      { id: "experts", label: "Active Experts (k)", min: 1, max: 8, step: 1, defaultVal: 4, unit: "experts" },
      { id: "batch", label: "Batch Token Pressure", min: 16, max: 256, step: 16, defaultVal: 64, unit: "tok/b" },
      { id: "lookahead", label: "Lookahead Lead Time", min: 0, max: 24, step: 2, defaultVal: 12, unit: "ms" },
    ],
  },
  {
    id: "sparse-kv",
    arxivId: "arXiv:2611.08421",
    title: "SparseKV: Dynamic Attention-Sink Eviction for 128k Monorepo Contexts",
    authors: "Frontier Context Group",
    date: "Nov 2026",
    coreIdea: "Retains initial attention sinks + recent tokens; dynamically evicts dead middle cache keys.",
    metricBadge: "-72% VRAM · 128k in 8GB",
    status: "verified",
    abstractTLDR: "Long-context LLMs crash consumer GPUs because the Key-Value (KV) cache grows linearly with every token. SparseKV observes that 88% of middle tokens carry zero attention mass after initial intake. It implements an automatic purge valve that keeps the context stream crisp.",
    physicalMachineName: "Glass Siphon Reservoir with Float Valve & Particle Purge",
    physicalMachineSubtitle: "Isometric Fluidic Memory Bank (Simulating Attention Cache)",
    specRows: [
      { label: "Max Context", value: "131,072 Tokens" },
      { label: "VRAM Footprint", value: "7.8 GB (Down from 31 GB)" },
      { label: "Attention Sinks", value: "First 4 Tokens Pinned" },
      { label: "Perplexity Drift", value: "< 0.08% on Codebase QA" },
    ],
    breakdownLayers: [
      {
        title: "Chamber A: The Permanent Attention Sink",
        description: "The very first 4 initial tokens act as an invariant sink attracting residual softmax mass.",
        mechanismRole: "Hardened Quartz Siphon Tip",
        deltaNote: "Never evicted, anchors softmax sum",
      },
      {
        title: "Chamber B: Dynamic Eviction Float Valve",
        description: "Monitors token attention scores. Tokens with query affinity under 0.002 are evacuated from VRAM to pinned host memory.",
        mechanismRole: "Spring-loaded Pressure Relief Valve",
        deltaNote: "Cuts middle buffer by 72%",
      },
      {
        title: "Chamber C: Local Rolling Sliding Window",
        description: "The most recent 4096 tokens remain in ultra-fast L2 cache for instant immediate grammar coherence.",
        mechanismRole: "Top Observation Glass Cylinder",
        deltaNote: "Zero latency hit on active generation",
      },
    ],
    interactiveControls: [
      { id: "context", label: "Context Window Length", min: 8, max: 128, step: 8, defaultVal: 64, unit: "k tokens" },
      { id: "threshold", label: "Eviction Sensitivity", min: 1, max: 10, step: 1, defaultVal: 4, unit: "sigma" },
    ],
  },
  {
    id: "tree-attention",
    arxivId: "arXiv:2611.19044",
    title: "Speculative Tree-Attention: Exact Mathematical Equivalence at 3.1x Decode",
    authors: "Systems Architecture Core",
    date: "Nov 2026",
    coreIdea: "Generates 6-token candidate branches in parallel; target model validates the tree in 1 forward pass.",
    metricBadge: "3.1x Decode · 0% Drift",
    status: "trending",
    abstractTLDR: "Autoregressive token generation is memory-bandwidth bound: each token requires loading the entire model weights once. Speculative Tree-Attention uses a tiny 1B draft model to generate a branching tree of candidates, and lets the 70B target verify all branches simultaneously.",
    physicalMachineName: "Dual-Spindle Multi-Tear Dial Plotter & Verifier Arm",
    physicalMachineSubtitle: "Isometric Mechanical Verification Rig (Simulating Speculative Drafts)",
    specRows: [
      { label: "Speedup Ratio", value: "3.12x End-to-End" },
      { label: "Draft Tree Depth", value: "6 Tokens Branching" },
      { label: "Verification FLOPs", value: "Single Combined Forward Pass" },
      { label: "Mathematical Delta", value: "Exact 0.000000 Perplexity Match" },
    ],
    breakdownLayers: [
      {
        title: "Mechanism 1: The 1B Draft Escapement",
        description: "Rapidly ticks out multiple parallel speculative continuations using a miniature gear-ratio model.",
        mechanismRole: "High-Speed Escapement Wheel",
        deltaNote: "Generates 6 candidates in 8ms",
      },
      {
        title: "Mechanism 2: Tree Masking Matrix",
        description: "Creates an asymmetric attention mask so candidate tokens can attend to their own branch ancestors without leakage.",
        mechanismRole: "Slotted Optical Coding Disc",
        deltaNote: "Parallel validation without cross-talk",
      },
      {
        title: "Mechanism 3: The Target Oracle Plunger",
        description: "Target 70B model inspects the tree in a single pass, accepting the longest valid sequence and rejecting hallucinatory branches.",
        mechanismRole: "Precision Caliper Verification Head",
        deltaNote: "Accepts 3.8 tokens avg per forward pass",
      },
    ],
    interactiveControls: [
      { id: "depth", label: "Speculative Tree Depth", min: 2, max: 8, step: 1, defaultVal: 5, unit: "levels" },
      { id: "acceptance", label: "Target Model Agreement", min: 50, max: 98, step: 2, defaultVal: 78, unit: "%" },
    ],
  },
];

export interface ResearchPaperDeconstruction {
  id: string;
  arxivId: string;
  arxivUrl?: string;
  category?: string;
  accent?: string;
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
  {
    id: "deepseek-r1",
    arxivId: "arXiv:2501.12948",
    arxivUrl: "https://arxiv.org/abs/2501.12948",
    category: "REASONING RL",
    accent: "#3B82F6",
    title: "DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning",
    authors: "DeepSeek-AI Research",
    date: "Jan 2025",
    coreIdea: "Pure RL without SFT warm-up induces emergent self-verification, backtracking, and long chain-of-thought.",
    metricBadge: "79.8% AIME · Pure GRPO RL",
    status: "breakthrough",
    abstractTLDR: "By applying Group Relative Policy Optimization (GRPO) directly to a base model using only verifiable math and code rewards, DeepSeek-R1 autonomously discovers 'aha moments'—allocating extra test-time tokens to re-evaluate flawed steps.",
    physicalMachineName: "Self-Correcting Escapement & Verifier Loop",
    physicalMachineSubtitle: "Reinforcement-Driven Chain-of-Thought Feedback Engine",
    specRows: [
      { label: "RL Algorithm", value: "GRPO (No Critic Network)" },
      { label: "AIME 2024 Pass@1", value: "79.8%" },
      { label: "MATH-500", value: "97.3%" },
      { label: "Emergent Behavior", value: "Self-Reflection & Backtracking" },
    ],
    breakdownLayers: [
      {
        title: "Stage 1: Zero-SFT RL Exploration",
        description: "Base model explores reasoning trajectories rewarded purely on final answer correctness and format.",
        mechanismRole: "Unconstrained Search Governor",
        deltaNote: "Triggers spontaneous 'Aha' backtracking",
      },
      {
        title: "Stage 2: Rejection Sampling & Cold Start",
        description: "Curates clean multi-page reasoning traces to stabilize readability and multilingual coherence.",
        mechanismRole: "Editorial Trace Filter",
        deltaNote: "Eliminates language mixing",
      },
    ],
    interactiveControls: [],
  },
  {
    id: "flash-attention-3",
    arxivId: "arXiv:2407.08608",
    arxivUrl: "https://arxiv.org/abs/2407.08608",
    category: "GPU KERNELS",
    accent: "#10B981",
    title: "FlashAttention-3: Fast and Accurate Attention with Asynchrony and Low-Precision",
    authors: "Tri Dao, Jay Shah et al.",
    date: "Jul 2024",
    coreIdea: "Overlaps Hopper TMA tensor memory copies with WGMMA warp-group math and FP8 block quantization.",
    metricBadge: "740 TFLOPs/s · 75% H100 Util",
    status: "verified",
    abstractTLDR: "FlashAttention-3 exploits NVIDIA Hopper asynchronous hardware instructions (TMA & WGMMA) to overlap softmax exponentials with matrix multiplies, pushing H100 FP16 utilization to 75% and FP8 near 1.2 PFLOPs/s.",
    physicalMachineName: "Asynchronous Twin-Piston Hopper Pipeline",
    physicalMachineSubtitle: "Warp-Specialized Tensor Core Execution Rig",
    specRows: [
      { label: "Peak FP16", value: "740 TFLOPs/s (75% H100)" },
      { label: "Peak FP8", value: "1.2 PFLOPs/s" },
      { label: "Hardware Unit", value: "TMA + WGMMA Async" },
      { label: "Numeric Error", value: "2.6x lower FP8 RMSE" },
    ],
    breakdownLayers: [
      {
        title: "Producer-Consumer Warp Specialization",
        description: "Dedicates separate warps to async SRAM data loading while compute warps execute continuous GEMMs.",
        mechanismRole: "Dual-Channel DMA Conveyor",
        deltaNote: "Hides HBM memory latency completely",
      },
      {
        title: "Incoherent Processing in FP8",
        description: "Applies Hadamard random rotations before FP8 quantization to suppress outlier quantization error.",
        mechanismRole: "Precision Signal Scrambler",
        deltaNote: "2.6x lower error than baseline FP8",
      },
    ],
    interactiveControls: [],
  },
  {
    id: "mamba-2",
    arxivId: "arXiv:2405.21060",
    arxivUrl: "https://arxiv.org/abs/2405.21060",
    category: "STATE SPACE",
    accent: "#F59E0B",
    title: "Transformers are SSMs: Structured State Space Duality (Mamba-2)",
    authors: "Tri Dao & Albert Gu",
    date: "May 2024",
    coreIdea: "Proves mathematical equivalence between linear attention and selective state space models via semiseparable matrices.",
    metricBadge: "2–8x Faster · Linear O(N)",
    status: "verified",
    abstractTLDR: "State Space Duality (SSD) bridges Transformer attention and recurrent State Space Models, enabling Mamba-2 to train on Tensor Cores using block-matrix multiplications while retaining O(1) per-token inference memory.",
    physicalMachineName: "Duality Gearbox (Recurrent ↔ Matrix)",
    physicalMachineSubtitle: "Semiseparable Block-Matrix State Compressor",
    specRows: [
      { label: "Complexity", value: "O(N) Time · O(1) State" },
      { label: "Training Speedup", value: "2–8x over Mamba-1" },
      { label: "State Dimension", value: "8x Larger (d_state=128)" },
      { label: "Core Theorem", value: "State Space Duality (SSD)" },
    ],
    breakdownLayers: [
      {
        title: "Diagonal + Low-Rank Block Decomposition",
        description: "Splits sequence into chunks: intra-chunk runs as fast matmul on Tensor Cores; inter-chunk passes tiny recurrent state.",
        mechanismRole: "Hybrid Parallel-Recurrent Coupler",
        deltaNote: "Full Tensor Core saturation",
      },
    ],
    interactiveControls: [],
  },
  {
    id: "bitnet-158",
    arxivId: "arXiv:2402.17764",
    arxivUrl: "https://arxiv.org/abs/2402.17764",
    category: "QUANTIZATION",
    accent: "#A78BFA",
    title: "The Era of 1-bit LLMs: All Large Language Models are in 1.58 Bits",
    authors: "Microsoft Research",
    date: "Feb 2024",
    coreIdea: "Constrains every weight to ternary {-1, 0, +1}, replacing floating-point multiplications with pure integer additions.",
    metricBadge: "71.4x Less Energy · 1.58-bit",
    status: "trending",
    abstractTLDR: "BitNet b1.58 trains weights natively in ternary space {-1, 0, +1}. Because weights are no longer floats, matrix multiplication collapses into simple addition and subtraction—slashing memory bandwidth and energy by over an order of magnitude.",
    physicalMachineName: "Ternary Abacus Logic Gate",
    physicalMachineSubtitle: "Zero-Multiplier Integer Addition Core",
    specRows: [
      { label: "Weight Precision", value: "1.58 Bits {-1, 0, +1}" },
      { label: "Arithmetic Energy", value: "-71.4x vs FP16" },
      { label: "Memory Footprint", value: "-3.55x at 3B+ Scale" },
      { label: "Perplexity Parity", value: "Matches FP16 LLaMA at 3B+" },
    ],
    breakdownLayers: [
      {
        title: "Absmean Ternary Quantizer",
        description: "Scales weights by average absolute magnitude and rounds to {-1, 0, +1} with Straight-Through Estimator.",
        mechanismRole: "3-State Mechanical Detent",
        deltaNote: "Eliminates FMA multipliers",
      },
    ],
    interactiveControls: [],
  },
  {
    id: "ring-attention",
    arxivId: "arXiv:2310.01889",
    arxivUrl: "https://arxiv.org/abs/2310.01889",
    category: "DISTRIBUTED",
    accent: "#EC4899",
    title: "Ring Attention with Blockwise Transformers for Near-Infinite Context",
    authors: "Hao Liu, Matei Zaharia, Pieter Abbeel",
    date: "Oct 2023",
    coreIdea: "Distributes million-token sequences across a ring of GPUs, overlapping KV communication with attention compute.",
    metricBadge: "1M+ Context · Zero Overhead",
    status: "verified",
    abstractTLDR: "Ring Attention breaks the single-GPU VRAM wall for ultra-long contexts by arranging devices in a logical ring. Each GPU computes local attention while asynchronously passing its KV block to its neighbor.",
    physicalMachineName: "Circular Bucket-Brigade Ring Bus",
    physicalMachineSubtitle: "Zero-Stall Multi-Node KV Conveyor",
    specRows: [
      { label: "Context Scale", value: "1M–10M+ Tokens" },
      { label: "Comm Overhead", value: "Hidden Behind Compute" },
      { label: "Topology", value: "Peer-to-Peer Ring" },
      { label: "Approximation", value: "Exact (Zero Loss)" },
    ],
    breakdownLayers: [
      {
        title: "P2P Ring KV Rotation",
        description: "While GPU_i computes Q_i × K_j, it simultaneously sends K_j, V_j to GPU_(i+1) over NVLink.",
        mechanismRole: "Synchronous Ring Carousel",
        deltaNote: "Scales context linearly with GPU count",
      },
    ],
    interactiveControls: [],
  },
  {
    id: "dit-transformers",
    arxivId: "arXiv:2212.09748",
    arxivUrl: "https://arxiv.org/abs/2212.09748",
    category: "GENERATIVE",
    accent: "#E42B1A",
    title: "Scalable Diffusion Models with Transformers (DiT)",
    authors: "William Peebles & Saining Xie",
    date: "Dec 2022",
    coreIdea: "Replaces the convolutional U-Net backbone in latent diffusion with a pure patchified Vision Transformer.",
    metricBadge: "2.27 FID · Scaling Laws",
    status: "verified",
    abstractTLDR: "DiT demonstrated that U-Net inductive biases are unnecessary for high-fidelity image and video synthesis. Replacing U-Nets with adaLN-Zero conditioned Transformers unlocked predictable Gflops scaling laws powering modern video models.",
    physicalMachineName: "Latent Patch Denoising Loom",
    physicalMachineSubtitle: "Adaptive LayerNorm-Zero Transformer Grid",
    specRows: [
      { label: "ImageNet 256 FID", value: "2.27 (SOTA)" },
      { label: "Conditioning", value: "adaLN-Zero Modulation" },
      { label: "Architecture", value: "Pure ViT on VAE Latents" },
      { label: "Impact", value: "Backbone of Sora / Flux" },
    ],
    breakdownLayers: [
      {
        title: "adaLN-Zero Conditioning",
        description: "Regresses dimension-wise scale, shift, and residual gate parameters directly from timestep and class embeddings.",
        mechanismRole: "Precision Modulation Valve",
        deltaNote: "Clean identity initialization",
      },
    ],
    interactiveControls: [],
  },
  {
    id: "dpo-alignment",
    arxivId: "arXiv:2305.18290",
    arxivUrl: "https://arxiv.org/abs/2305.18290",
    category: "ALIGNMENT",
    accent: "#06B6D4",
    title: "Direct Preference Optimization: Your Language Model is Secretly a Reward Model",
    authors: "Rafael Rafailov, Chelsea Finn et al.",
    date: "May 2023",
    coreIdea: "Eliminates the RLHF reward model and PPO loop via a closed-form Bradley-Terry cross-entropy objective.",
    metricBadge: "Zero PPO · Closed-Form RLHF",
    status: "verified",
    abstractTLDR: "DPO proves that the optimal KL-constrained RLHF policy has an exact analytical mapping to the reward function, turning unstable 4-model PPO training into a simple, stable binary classification loss over preference pairs.",
    physicalMachineName: "Closed-Form Preference Balance Scale",
    physicalMachineSubtitle: "Direct Policy-to-Reward Analytical Bridge",
    specRows: [
      { label: "Models Required", value: "2 (Down from 4 in PPO)" },
      { label: "Stability", value: "Supervised Loss Convergence" },
      { label: "KL Constraint", value: "Implicitly Exact" },
      { label: "Adoption", value: "Universal Post-Training" },
    ],
    breakdownLayers: [
      {
        title: "Implicit Reward Parameterization",
        description: "Expresses reward directly as log-ratio between current policy and frozen reference policy.",
        mechanismRole: "Analytical Fulcrum Arm",
        deltaNote: "Zero reward-hacking drift",
      },
    ],
    interactiveControls: [],
  },
  {
    id: "paged-attention",
    arxivId: "arXiv:2309.06180",
    arxivUrl: "https://arxiv.org/abs/2309.06180",
    category: "SERVING",
    accent: "#84CC16",
    title: "Efficient Memory Management for LLM Serving with PagedAttention (vLLM)",
    authors: "Woosuk Kwon, Ion Stoica et al.",
    date: "Sep 2023",
    coreIdea: "Applies OS virtual memory paging to KV caches, eliminating fragmentation and enabling copy-on-write beam sharing.",
    metricBadge: "2–4x Throughput · <4% Waste",
    status: "verified",
    abstractTLDR: "Contiguous KV-cache pre-allocation wastes 60–80% of GPU memory on fragmentation. PagedAttention splits KV caches into non-contiguous physical blocks mapped by a page table, multiplying batch size and serving throughput.",
    physicalMachineName: "Virtual Memory Page-Table Switchboard",
    physicalMachineSubtitle: "Non-Contiguous KV Block Allocator",
    specRows: [
      { label: "Memory Waste", value: "< 4% (Down from 70%)" },
      { label: "Throughput Gain", value: "2x–4x Higher Req/s" },
      { label: "Prefix Sharing", value: "Copy-on-Write Blocks" },
      { label: "Engine", value: "vLLM Core" },
    ],
    breakdownLayers: [
      {
        title: "Logical-to-Physical KV Block Table",
        description: "Allocates fixed 16-token KV pages on demand, allowing parallel samples to share identical prompt pages.",
        mechanismRole: "OS MMU Translation Register",
        deltaNote: "Zero pre-allocation waste",
      },
    ],
    interactiveControls: [],
  },
  {
    id: "mixture-of-depths",
    arxivId: "arXiv:2404.02258",
    arxivUrl: "https://arxiv.org/abs/2404.02258",
    category: "ARCHITECTURE",
    accent: "#F97316",
    title: "Mixture-of-Depths: Dynamically Allocating Compute in Transformer-Based LMs",
    authors: "Google DeepMind",
    date: "Apr 2024",
    coreIdea: "Routes only the top-k hardest tokens through each Transformer block; easy tokens skip via residual highway.",
    metricBadge: "-50% FLOPs · Faster Step",
    status: "trending",
    abstractTLDR: "Not every token needs 32 layers of self-attention. Mixture-of-Depths uses a per-layer static-capacity router to let filler tokens bypass heavy attention/MLP blocks completely, cutting FLOPs in half without hurting loss.",
    physicalMachineName: "Dynamic Layer-Bypass Express Rail",
    physicalMachineSubtitle: "Per-Token Compute Depth Router",
    specRows: [
      { label: "Compute Savings", value: "Up to 50% FLOPs Cut" },
      { label: "Tensor Shapes", value: "Static (XLA/CUDA Friendly)" },
      { label: "Skip Path", value: "Direct Residual Bypass" },
      { label: "Step Speedup", value: "1.6x Faster Wall-Clock" },
    ],
    breakdownLayers: [
      {
        title: "Fixed-Capacity Top-k Layer Router",
        description: "Ranks tokens per layer and sends only top-k% into attention+MLP; others pass straight through residual.",
        mechanismRole: "Express Bypass Track",
        deltaNote: "Zero dynamic shape recompilation",
      },
    ],
    interactiveControls: [],
  },
];

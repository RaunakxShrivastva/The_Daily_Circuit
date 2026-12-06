export type StudioArchetype = 'loop' | 'router' | 'pipeline' | 'hierarchy' | 'compare';

export interface StudioNode {
  id: string;
  label: string;
  shape: 'slab' | 'stack' | 'gate' | 'rack';
  paperRef: string;
  summary: string;
  analogy: string;
  formula: string;
  tensors: string;
}

export interface StudioStep {
  label: string;
  activeNodes: string[];
  plainEnglish: string;
  liveTrace: string;
}

export interface StudioPaper {
  id: string;
  shortTitle: string;
  paperTitle: string;
  authors: string;
  arxivId: string;
  pdfUrl: string;
  totalPages: number;
  archetype: StudioArchetype;
  tag: string;
  summary: string;
  coreInsight: string;
  slider: {
    label: string;
    min: number;
    max: number;
    default: number;
    unit: string;
  };
  breakIt: {
    title: string;
    reason: string;
  };
  nodes: StudioNode[];
  steps: StudioStep[];
  mindmap: {
    problem: string;
    breakthrough: string;
    results: string;
    limitations: string;
  };
}

export const CURATED_STUDIO_PAPERS: StudioPaper[] = [
  {
    id: 'deepseek-r1',
    shortTitle: 'DeepSeek-R1',
    paperTitle: 'DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning',
    authors: 'DeepSeek-AI · Jan 2025',
    arxivId: '2501.12948',
    pdfUrl: 'https://arxiv.org/pdf/2501.12948',
    totalPages: 22,
    archetype: 'loop',
    tag: 'REASONING RL · GRPO',
    summary:
      'Shows pure reinforcement learning with rule-based rewards triggers emergent self-correction and "Aha moments" without human reasoning labels.',
    coreInsight:
      'Pure RL with deterministic rule-based rewards triggers emergent self-correction ("Aha moments") without human-labeled reasoning traces.',
    slider: { label: 'GROUP SIZE (G)', min: 2, max: 16, default: 8, unit: 'rollouts' },
    breakIt: {
      title: 'Rule-Based Reward Gate Disabled',
      reason:
        'Without deterministic accuracy verification, GRPO cannot separate valid logic from fluent hallucinations—reasoning loops endlessly.',
    },
    nodes: [
      {
        id: 'prompt',
        label: 'VERIFIABLE PROMPT',
        shape: 'slab',
        paperRef: 'Sec 2.2 · p.4',
        summary: 'A verifiable math or coding problem enters the model.',
        analogy: 'Giving a student a math problem with an objective answer key.',
        formula: 'q ~ P(Q)',
        tensors: 'Prompt: [1, L_q]',
      },
      {
        id: 'rollouts',
        label: 'GROUP ROLLOUTS (G)',
        shape: 'stack',
        paperRef: 'Sec 2.1 · p.3',
        summary: 'Samples G parallel reasoning chains inside <think> blocks.',
        analogy: 'Writing 8 scratchpad attempts side by side.',
        formula: '{o_1..o_G} ~ pi_old(.|q)',
        tensors: 'Rollouts: [G, T_max]',
      },
      {
        id: 'reward',
        label: 'RULE REWARD GATE',
        shape: 'gate',
        paperRef: 'Sec 2.2.2 · p.5',
        summary: 'Deterministic verifier scores exact correctness (+1 / 0).',
        analogy: 'An automated unit test that cannot be bluffed.',
        formula: 'r_i = R_acc(o_i) + R_fmt(o_i)',
        tensors: 'Rewards: [G]',
      },
      {
        id: 'grpo',
        label: 'GRPO UPDATE',
        shape: 'slab',
        paperRef: 'Sec 2.1 · p.4',
        summary: 'Computes group-relative advantage without a separate critic.',
        analogy: 'Grading each attempt against the group average.',
        formula: 'A_i = (r_i - mean(r)) / std(r)',
        tensors: 'Advantage: [G, 1]',
      },
    ],
    steps: [
      {
        label: '1. Prompt',
        activeNodes: ['prompt'],
        plainEnglish: 'A verifiable math or code question enters DeepSeek-R1.',
        liveTrace: 'Prompt: "Solve x^2 - 5x + 6 = 0"\nTask: Emit <think> trace + final answer',
      },
      {
        label: '2. Rollouts',
        activeNodes: ['prompt', 'rollouts'],
        plainEnglish: 'The model generates G parallel chains of thought simultaneously.',
        liveTrace:
          'o_1: x=2,3 ✓  |  o_2: x=-2,3 ✗\no_3: "Wait, let me re-check (-2)(-3)=6..." ✓',
      },
      {
        label: '3. Verify',
        activeNodes: ['rollouts', 'reward'],
        plainEnglish: 'Rule-based math/code checks score accuracy without reward-model drift.',
        liveTrace: 'Rule Verifier -> [o_1: +1.0, o_2: 0.0, o_3: +1.0]',
      },
      {
        label: '4. GRPO Loop',
        activeNodes: ['reward', 'grpo', 'rollouts'],
        plainEnglish: 'Group-relative advantage reinforces self-checking reasoning steps.',
        liveTrace: 'Advantage(o_3) = +0.71 -> Reinforce reflection tokens',
      },
    ],
    mindmap: {
      problem: 'Supervised reasoning traces are costly to curate and cap generalization on novel problems.',
      breakthrough: 'Pure RL via GRPO + rule-based rewards unlocks emergent self-reflection.',
      results: 'Strong gains on AIME & MATH benchmarks; distills cleanly into compact dense models.',
      limitations: 'Early R1-Zero runs needed cold-start formatting polish for human readability.',
    },
  },
  {
    id: 'deepseek-v3',
    shortTitle: 'DeepSeek-V3',
    paperTitle: 'DeepSeek-V3: Auxiliary-Loss-Free Mixture-of-Experts with Multi-Head Latent Attention',
    authors: 'DeepSeek-AI · Dec 2024',
    arxivId: '2412.19437',
    pdfUrl: 'https://arxiv.org/pdf/2412.19437',
    totalPages: 53,
    archetype: 'router',
    tag: 'SPARSE MOE · 671B',
    summary:
      'Activates 37B of 671B parameters per token using dynamic bias load balancing and compressed Multi-Head Latent Attention.',
    coreInsight:
      'Activates only 37B of 671B total parameters per token using sparse fine-grained experts and auxiliary-loss-free load balancing.',
    slider: { label: 'TOP-K EXPERTS', min: 1, max: 6, default: 2, unit: 'of 8 active' },
    breakIt: {
      title: 'Dynamic Bias Load Balancing Disabled',
      reason:
        'Routing collapses onto 1–2 hot experts while remaining experts sit idle—causing GPU bottlenecks and wasted compute.',
    },
    nodes: [
      {
        id: 'token',
        label: 'TOKEN EMBEDDING',
        shape: 'slab',
        paperRef: 'Sec 2.1 · p.4',
        summary: 'Token representation enters the sparse MoE feed-forward block.',
        analogy: 'A request arriving at a smart dispatch desk.',
        formula: 'u_t = MLA(h_t)',
        tensors: 'Hidden: [B, T, 7168]',
      },
      {
        id: 'gate',
        label: 'SPARSE ROUTER',
        shape: 'gate',
        paperRef: 'Sec 2.1.2 · p.6',
        summary: 'Selects Top-K experts using affinity scores + dynamic bias.',
        analogy: 'Routing each task to only the best-suited specialists.',
        formula: 'g_i = TopK(s_i + b_i)',
        tensors: 'Gates: [B, T, K]',
      },
      {
        id: 'experts',
        label: 'EXPERT BANK',
        shape: 'rack',
        paperRef: 'Sec 2.1.2 · p.5',
        summary: 'Only active experts execute matrix multiplications per token.',
        analogy: '8 specialist units where only K light up per token.',
        formula: 'h_out = sum(g_i * FFN_i(u_t))',
        tensors: 'Active: 37B / 671B',
      },
      {
        id: 'merge',
        label: 'WEIGHTED SUM',
        shape: 'slab',
        paperRef: 'Sec 2.1 · p.6',
        summary: 'Combines routed expert outputs with the shared expert.',
        analogy: 'Merging specialist outputs into one coherent reply.',
        formula: 'y_t = u_t + Shared(u_t) + Routed(u_t)',
        tensors: 'Output: [B, T, 7168]',
      },
    ],
    steps: [
      {
        label: '1. Input',
        activeNodes: ['token'],
        plainEnglish: 'Token hidden states enter with compressed MLA key-value representations.',
        liveTrace: 'Token enters MoE layer | MLA KV cache compact',
      },
      {
        label: '2. Route',
        activeNodes: ['token', 'gate'],
        plainEnglish: 'Router scores experts with bias adjustment to keep load balanced.',
        liveTrace: 'Selected Top-2 experts -> Remaining experts bypassed',
      },
      {
        label: '3. Experts',
        activeNodes: ['gate', 'experts'],
        plainEnglish: 'Selected expert cylinders fire in parallel while idle ones save FLOPs.',
        liveTrace: 'Active experts compute token-specific transformations',
      },
      {
        label: '4. Merge',
        activeNodes: ['experts', 'merge'],
        plainEnglish: 'Active expert outputs sum cleanly back into the residual stream.',
        liveTrace: 'Residual + Shared + Top-K weighted sum complete',
      },
    ],
    mindmap: {
      problem: 'Huge dense models cost too much to train/serve; auxiliary MoE losses can hurt accuracy.',
      breakthrough: 'Auxiliary-loss-free bias balancing + Multi-Head Latent Attention + FP8 training.',
      results: 'High-efficiency pre-training and frontier-competitive coding & reasoning performance.',
      limitations: 'Full 671B parameter footprint still requires multi-GPU memory capacity.',
    },
  },
  {
    id: 'transformer',
    shortTitle: 'Transformer',
    paperTitle: 'Attention Is All You Need: Scaled Dot-Product Multi-Head Attention',
    authors: 'Vaswani et al. · Jun 2017',
    arxivId: '1706.03762',
    pdfUrl: 'https://arxiv.org/pdf/1706.03762',
    totalPages: 15,
    archetype: 'pipeline',
    tag: 'FOUNDATION · ATTENTION',
    summary:
      'Replaces sequential recurrence with parallel Multi-Head Self-Attention so any two tokens connect in O(1) path length.',
    coreInsight:
      'Replaces sequential recurrence with parallel Multi-Head Self-Attention, connecting any two tokens in O(1) path length.',
    slider: { label: 'ATTENTION HEADS', min: 1, max: 16, default: 8, unit: 'heads' },
    breakIt: {
      title: 'Positional Encoding Removed',
      reason:
        'Without order embeddings, attention becomes order-blind—shuffling word order no longer changes token representations.',
    },
    nodes: [
      {
        id: 'embed',
        label: 'EMBED + POS',
        shape: 'slab',
        paperRef: 'Sec 3.5 · p.6',
        summary: 'Maps tokens to embeddings and adds positional signals.',
        analogy: 'Numbering words before analyzing them together.',
        formula: 'X = Emb(w) + PE(pos)',
        tensors: '[B, T, d_model]',
      },
      {
        id: 'qkv',
        label: 'Q / K / V PROJ',
        shape: 'slab',
        paperRef: 'Sec 3.2.2 · p.4',
        summary: 'Projects tokens into Query, Key, and Value heads.',
        analogy: 'Creating a query, a lookup key, and a value per word.',
        formula: 'Q=XW_Q, K=XW_K, V=XW_V',
        tensors: '[B, H, T, d_k]',
      },
      {
        id: 'attn',
        label: 'SELF-ATTENTION',
        shape: 'gate',
        paperRef: 'Sec 3.2.1 · p.4',
        summary: 'Computes scaled dot-product attention weights across tokens.',
        analogy: 'Spotlight weights showing which words inform each token.',
        formula: 'Attn = softmax(QK^T / sqrt(d_k)) V',
        tensors: '[B, H, T, T]',
      },
      {
        id: 'ffn',
        label: 'FFN + RESIDUAL',
        shape: 'slab',
        paperRef: 'Sec 3.3 · p.5',
        summary: 'Applies feed-forward layers with residual normalization.',
        analogy: 'Refining each token representation after gathering context.',
        formula: 'FFN(x) = max(0, xW_1+b_1)W_2+b_2',
        tensors: '[B, T, d_model]',
      },
    ],
    steps: [
      {
        label: '1. Embed',
        activeNodes: ['embed'],
        plainEnglish: 'Tokens are embedded in parallel with positional encoding.',
        liveTrace: 'Sequence [B, T, d_model] + positional signal ready',
      },
      {
        label: '2. QKV',
        activeNodes: ['embed', 'qkv'],
        plainEnglish: 'Linear projections split representations across H attention heads.',
        liveTrace: 'H parallel heads created for multi-subspace focus',
      },
      {
        label: '3. Attend',
        activeNodes: ['qkv', 'attn'],
        plainEnglish: 'Scaled dot products let every token attend directly to context.',
        liveTrace: 'Attention scores normalized via softmax(QK^T / sqrt(d_k))',
      },
      {
        label: '4. FFN',
        activeNodes: ['attn', 'ffn'],
        plainEnglish: 'Feed-forward networks and residual connections finalize the block.',
        liveTrace: 'Layer output [B, T, d_model] forwarded to next block',
      },
    ],
    mindmap: {
      problem: 'Sequential RNN recurrence slows training and struggles across long token distances.',
      breakthrough: 'Parallel Multi-Head Self-Attention with constant O(1) path length.',
      results: 'Strong machine translation benchmarks with vastly higher training parallelism.',
      limitations: 'Quadratic O(T^2) attention matrix scaling for very long sequences.',
    },
  },
  {
    id: 'flashattention-2',
    shortTitle: 'FlashAttention-2',
    paperTitle: 'FlashAttention-2: Faster Attention with Better Parallelism and Work Partitioning',
    authors: 'Tri Dao · Jul 2023',
    arxivId: '2307.08691',
    pdfUrl: 'https://arxiv.org/pdf/2307.08691',
    totalPages: 17,
    archetype: 'hierarchy',
    tag: 'SYSTEMS · GPU KERNELS',
    summary:
      'Tiles Q, K, V blocks inside fast on-chip SRAM with online softmax to cut slow HBM memory traffic and boost GPU utilization.',
    coreInsight:
      'Avoids materializing large N×N attention matrices in slow GPU HBM by tiling blocks in fast on-chip SRAM.',
    slider: { label: 'SRAM BLOCK SIZE', min: 32, max: 256, default: 128, unit: 'tokens' },
    breakIt: {
      title: 'SRAM Tiling Bypassed',
      reason:
        'Writing full N×N attention scores to HBM saturates memory bandwidth and increases memory footprint sharply on long contexts.',
    },
    nodes: [
      {
        id: 'hbm',
        label: 'GPU HBM MEMORY',
        shape: 'slab',
        paperRef: 'Sec 2.1 · p.2',
        summary: 'Large high-capacity memory with lower bandwidth than on-chip SRAM.',
        analogy: 'Large main storage with slower access speed.',
        formula: 'HBM IO: O(N^2 d / M)',
        tensors: 'Q, K, V: [N, d]',
      },
      {
        id: 'sram',
        label: 'ON-CHIP SRAM',
        shape: 'gate',
        paperRef: 'Sec 3.1 · p.4',
        summary: 'Fast on-chip cache where tiled blocks are fused together.',
        analogy: 'Fast local desk workspace for active blocks.',
        formula: 'Tiles: Q_i[B_r, d], K_j[B_c, d]',
        tensors: 'Tile: [B_r, B_c]',
      },
      {
        id: 'online',
        label: 'ONLINE SOFTMAX',
        shape: 'slab',
        paperRef: 'Sec 3.1.1 · p.5',
        summary: 'Updates running softmax statistics tile-by-tile without full N×N materialization.',
        analogy: 'Tracking running totals cleanly across chunks.',
        formula: 'm_new = max(m_old, rowmax(S_ij))',
        tensors: 'Running Stats: [B_r]',
      },
      {
        id: 'out',
        label: 'FUSED OUTPUT',
        shape: 'slab',
        paperRef: 'Sec 3.2 · p.6',
        summary: 'Writes exact final attention output back to HBM.',
        analogy: 'Returning only the finished result.',
        formula: 'Exact Attention Output O',
        tensors: 'Output: [N, d]',
      },
    ],
    steps: [
      {
        label: '1. HBM',
        activeNodes: ['hbm'],
        plainEnglish: 'Input Q, K, V tensors start in GPU HBM.',
        liveTrace: 'Avoiding full [N, N] HBM write bottleneck',
      },
      {
        label: '2. Tile',
        activeNodes: ['hbm', 'sram'],
        plainEnglish: 'Blocks of Q, K, and V stream into fast on-chip SRAM.',
        liveTrace: 'Streaming SRAM tiles across GPU streaming multiprocessors',
      },
      {
        label: '3. Softmax',
        activeNodes: ['sram', 'online'],
        plainEnglish: 'Online softmax rescales attention blocks in-place.',
        liveTrace: 'Incremental max & sum update without N×N storage',
      },
      {
        label: '4. Output',
        activeNodes: ['online', 'out'],
        plainEnglish: 'Final exact output is written back to HBM.',
        liveTrace: 'Exact attention output emitted with higher GPU occupancy',
      },
    ],
    mindmap: {
      problem: 'Attention is often memory-bandwidth bound due to repeated HBM reads/writes.',
      breakthrough: 'IO-aware SRAM tiling, online softmax fusion, and improved work partitioning.',
      results: 'Substantial speedup over FlashAttention-1 and higher hardware FLOP utilization.',
      limitations: 'Requires low-level GPU kernel tuning for specific hardware architectures.',
    },
  },
  {
    id: 'lora',
    shortTitle: 'LoRA',
    paperTitle: 'LoRA: Low-Rank Adaptation of Large Language Models',
    authors: 'Hu et al. · Jun 2021',
    arxivId: '2106.09685',
    pdfUrl: 'https://arxiv.org/pdf/2106.09685',
    totalPages: 13,
    archetype: 'compare',
    tag: 'FINE-TUNING · LOW-RANK',
    summary:
      'Freezes pretrained weights W_0 and trains compact low-rank matrices A and B, cutting trainable parameters with zero inference overhead.',
    coreInsight:
      'Freezes pretrained weights W_0 and injects trainable low-rank matrices A and B (Delta W = B·A) with zero inference latency.',
    slider: { label: 'LORA RANK (r)', min: 2, max: 64, default: 8, unit: 'rank' },
    breakIt: {
      title: 'Adapter B Non-Zero Init',
      reason:
        'Non-zero initial B·A injects immediate random perturbation into pretrained activations before training begins.',
    },
    nodes: [
      {
        id: 'frozen',
        label: 'FROZEN W_0',
        shape: 'slab',
        paperRef: 'Sec 4.1 · p.4',
        summary: 'Pretrained base weights stay frozen during adaptation.',
        analogy: 'Keeping the original reference book untouched.',
        formula: 'h_base = W_0 · x (frozen)',
        tensors: 'W_0: [d, d]',
      },
      {
        id: 'down',
        label: 'LOW-RANK A',
        shape: 'slab',
        paperRef: 'Sec 4.1 · p.4',
        summary: 'Projects activations down to rank r.',
        analogy: 'Compressing notes into a compact summary.',
        formula: 'z = A · x',
        tensors: 'A: [r, d]',
      },
      {
        id: 'up',
        label: 'LOW-RANK B',
        shape: 'slab',
        paperRef: 'Sec 4.1 · p.4',
        summary: 'Projects rank-r representation back to model dimension.',
        analogy: 'Expanding task notes back to full width.',
        formula: 'delta_h = (alpha/r) * B · z',
        tensors: 'B: [d, r]',
      },
      {
        id: 'merge',
        label: 'MERGED WEIGHTS',
        shape: 'gate',
        paperRef: 'Sec 4.1 · p.5',
        summary: 'Folds B·A into W_0 for inference with zero extra latency.',
        analogy: 'Combining notes cleanly before serving.',
        formula: 'W_merged = W_0 + (alpha/r) B·A',
        tensors: 'Extra Latency: 0 ms',
      },
    ],
    steps: [
      {
        label: '1. Freeze',
        activeNodes: ['frozen'],
        plainEnglish: 'Pretrained base weights remain frozen to save memory.',
        liveTrace: 'Base weights W_0 locked — no optimizer state needed',
      },
      {
        label: '2. Low-Rank',
        activeNodes: ['down', 'up'],
        plainEnglish: 'Small rank-r matrices A and B capture task updates.',
        liveTrace: 'Trainable low-rank factors A and B updated via gradients',
      },
      {
        label: '3. Combine',
        activeNodes: ['frozen', 'down', 'up'],
        plainEnglish: 'Frozen path and low-rank update sum during training.',
        liveTrace: 'h = W_0·x + (alpha/r) B(A·x)',
      },
      {
        label: '4. Merge',
        activeNodes: ['merge', 'frozen'],
        plainEnglish: 'B·A merges into W_0 at inference for zero latency penalty.',
        liveTrace: 'W_merged ready for deployment',
      },
    ],
    mindmap: {
      problem: 'Full fine-tuning large models requires high memory and large per-task checkpoints.',
      breakthrough: 'Trainable low-rank rank-decomposition matrices (B·A) alongside frozen weights.',
      results: 'Dramatically fewer trainable parameters and lower memory footprint with strong task quality.',
      limitations: 'Very low ranks may limit capacity on complex multi-domain shifts.',
    },
  },
];

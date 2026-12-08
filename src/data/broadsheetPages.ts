export type PageBeat =
  | 'Front Page'
  | 'AI & Research Lab'
  | 'Startups & Funding'
  | 'Systems, Hardware & OSS'
  | 'Policy & Security'
  | 'Deep Dive Feature'
  | 'Dispatches & Opportunities'
  | 'Classifieds & Signals';

export type ClassifiedKind = 'WANTED' | 'DEADLINE' | 'SPOTLIGHT' | 'CLASSIFIED';

export interface StoryEvidence {
  title: string;
  kind: 'paper' | 'filing' | 'dataset' | 'interview';
  detail: string;
  date: string;
}

export interface NewsStory {
  id: string;
  headline: string;
  subhead?: string;
  summary: string;
  source: string;
  sourceUrl: string;
  evidence: StoryEvidence[];
  readTime?: string;
  tag?: string;
  isLead?: boolean;
}

export interface ClassifiedBox {
  id: string;
  kind: ClassifiedKind;
  kicker: string;
  title: string;
  detail: string;
  meta?: string;
  href?: string;
  isSponsorSlot?: boolean;
}

export interface BroadsheetPage {
  pageNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  beat: PageBeat;
  mode: 'news-beat' | 'opportunities-signals';
  maxBoxes: number;
  stories: NewsStory[];
  classifieds: ClassifiedBox[];
}

export interface DailyEdition {
  editionDate: string;
  volumeLabel: string;
  pages: BroadsheetPage[];
}

export const BEST_MODELS_EFFICIENCY = [
  {
    model: 'DeepSeek-R1 (671B MoE)',
    active: '37B active / tok',
    throughput: '112 tok/s',
    efficiency: 'GRPO (No Critic, −50% RL VRAM)',
    href: 'https://arxiv.org/abs/2501.12948',
  },
  {
    model: 'DeepSeek-V3 (FP8)',
    active: '37B active / tok',
    throughput: '148 tok/s',
    efficiency: 'MLA KV Compression + Aux-Loss-Free',
    href: 'https://arxiv.org/abs/2412.19437',
  },
  {
    model: 'FlashAttention-2 Kernel',
    active: 'O(N) SRAM Tiling',
    throughput: '230 TFLOPs/s',
    efficiency: '2× A100 speedup vs FlashAttention-1',
    href: 'https://arxiv.org/abs/2307.08691',
  },
  {
    model: 'LoRA Adapter (r=8)',
    active: '0.1% trainable',
    throughput: '0 ms merge cost',
    efficiency: '3× lower fine-tune VRAM vs full weights',
    href: 'https://arxiv.org/abs/2106.09685',
  },
];

export const BROADSHEET_EDITION: DailyEdition = {
  editionDate: 'SUNDAY EDITION · VOL. XXIV',
  volumeLabel: 'THE DAILY CIRCUIT · 8-PAGE BROADSHEET',
  pages: [
    {
      pageNumber: 1,
      beat: 'Front Page',
      mode: 'news-beat',
      maxBoxes: 2,
      stories: [
        {
          id: 'p1-lead',
          headline: 'The Quiet Collapse of the Prompt Engineering Industry',
          subhead:
            'Retrieval wired into the runtime and schema-locked tool harnesses turned a standalone craft into system plumbing.',
          summary:
            'For three years enterprises paid specialists to coax language models with clever phrasing. In eight months, evaluation harnesses and runtime tool constraints absorbed that work into software architecture.',
          source: 'Anthropic Engineering · Agents',
          sourceUrl: 'https://www.anthropic.com/research/building-effective-agents',
          evidence: [
            {
              title: 'Building Effective Agents',
              kind: 'paper',
              detail: 'Anthropic engineering architecture notes on tool-use harnesses',
              date: 'Dec 2024',
            },
          ],
          readTime: '9 min',
          tag: 'LEAD DISPATCH',
          isLead: true,
        },
        {
          id: 'p1-weights',
          headline: 'Open-Weight Labs Force Frontier Benchmarks to Compete in the Open',
          summary:
            'Permissive commercial model releases forced proprietary labs to include open baselines in every ablation table.',
          source: 'HuggingFace Open LLM Hub',
          sourceUrl: 'https://huggingface.co/spaces/open-llm-leaderboard/open_llm_leaderboard',
          evidence: [
            {
              title: 'Open LLM Leaderboard Evaluation Ledger',
              kind: 'dataset',
              detail: 'Reproducible public weights evaluation suite',
              date: '2025–2026',
            },
          ],
          readTime: '7 min',
          tag: 'OPEN WEIGHTS',
        },
        {
          id: 'p1-reasoning',
          headline: 'Rule-Based Verifiers Replace Critic Networks in Reasoning RL',
          summary:
            'Group-relative advantage scoring cuts RL memory footprints roughly in half while triggering emergent self-correction.',
          source: 'arXiv:2501.12948 · DeepSeek-AI',
          sourceUrl: 'https://arxiv.org/abs/2501.12948',
          evidence: [
            {
              title: 'DeepSeek-R1 Technical Report',
              kind: 'paper',
              detail: 'GRPO objective & rule-based reward verification',
              date: 'Jan 2025',
            },
          ],
          readTime: '6 min',
          tag: 'FRONTIER RL',
        },
      ],
      classifieds: [
        {
          id: 'p1-box-wanted',
          kind: 'WANTED',
          kicker: 'WANTED · $2,500 REWARD',
          title: 'Fix Async KV-Cache Eviction Race in vLLM Scheduler',
          detail:
            'Reproducible under >128 concurrent streaming prompts with prefix caching enabled.',
          meta: 'vLLM · GitHub Issue',
          href: 'https://github.com/vllm-project/vllm',
        },
        {
          id: 'p1-box-spotlight',
          kind: 'SPOTLIGHT',
          kicker: 'FROM THE LAB · 3D ANATOMY',
          title: 'Interactive Visual Breakdown: DeepSeek-R1 GRPO Loop',
          detail:
            'Inspect the 3D CAD rollout stack, live advantage math sandbox, and PyTorch trainer.',
          meta: 'Research Studio · arXiv:2501.12948',
          href: '/?mode=research',
        },
      ],
    },
    {
      pageNumber: 2,
      beat: 'AI & Research Lab',
      mode: 'news-beat',
      maxBoxes: 2,
      stories: [
        {
          id: 'p2-moe',
          headline: 'Auxiliary-Loss-Free Routing Ends the Accuracy-Balance Trade-Off',
          subhead:
            'Dynamic non-gradient bias terms keep 256 routed experts evenly loaded without polluting cross-entropy.',
          summary:
            'By moving load balancing outside autograd into a lightweight bias update, sparse Mixture-of-Experts models activate just 37B of 671B parameters per token with zero router collapse.',
          source: 'arXiv:2412.19437 · DeepSeek-V3',
          sourceUrl: 'https://arxiv.org/abs/2412.19437',
          evidence: [
            {
              title: 'DeepSeek-V3 Technical Report',
              kind: 'paper',
              detail: 'Auxiliary-loss-free load balancing & MLA compression specs',
              date: 'Dec 2024',
            },
          ],
          readTime: '8 min',
          tag: 'SPARSE MOE',
          isLead: true,
        },
        {
          id: 'p2-protein',
          headline: 'Open Protein Folding Pipelines Scale Across Public Sequence Archives',
          summary:
            'Open-weight structural biology models continue to map millions of protein complexes directly from public sequence banks.',
          source: 'ESM / OpenFold Archive',
          sourceUrl: 'https://github.com/facebookresearch/esm',
          evidence: [
            {
              title: 'Evolutionary Scale Modeling (ESM) Repository',
              kind: 'dataset',
              detail: 'Open protein language model weights & folding atlas',
              date: '2024–2026',
            },
          ],
          readTime: '5 min',
          tag: 'AI FOR SCIENCE',
        },
        {
          id: 'p2-evals',
          headline: 'SWE-bench & Live Execution Sandboxes Replace Static Multiple-Choice Evals',
          summary:
            'Contamination audits pushed frontier labs toward live repository patch verification and held-out execution harnesses.',
          source: 'SWE-bench Official',
          sourceUrl: 'https://www.swebench.com/',
          evidence: [
            {
              title: 'SWE-bench Verified Dataset',
              kind: 'dataset',
              detail: 'Human-verified GitHub issue resolution benchmark',
              date: '2025',
            },
          ],
          readTime: '6 min',
          tag: 'EVALUATIONS',
        },
      ],
      classifieds: [
        {
          id: 'p2-box-spotlight',
          kind: 'SPOTLIGHT',
          kicker: 'LAB STUDIO · INTERACTIVE',
          title: 'Touch the Math: Scaled Dot-Product & Online Softmax',
          detail:
            'Drag live d_k and SRAM tile sliders to see HBM memory drop from O(N²) to O(N).',
          meta: 'Research Studio · 3D CAD + PyTorch',
          href: '/?mode=research',
        },
        {
          id: 'p2-box-deadline',
          kind: 'DEADLINE',
          kicker: 'CFP · OPENREVIEW',
          title: 'ICLR Mechanistic Interpretability & Sparse Circuits Workshop',
          detail:
            'Extended abstracts on attention head circuits, sparse autoencoders, and verifier dynamics.',
          meta: 'Submission Portal · OpenReview',
          href: 'https://openreview.net',
        },
      ],
    },
    {
      pageNumber: 3,
      beat: 'Startups & Funding',
      mode: 'news-beat',
      maxBoxes: 2,
      stories: [
        {
          id: 'p3-inference-econ',
          headline: 'Inference Infrastructure Startups Focus on Speculative Decoding & Quantized Kernels',
          subhead:
            'As raw token prices fall rapidly, durable margin shifts to deterministic latency SLAs and custom serving runtimes.',
          summary:
            'Teams building custom CUDA/Triton kernels, paged KV stores, and disaggregated prefill/decode schedulers are capturing enterprise inference workloads.',
          source: 'vLLM Project & Serving Benchmarks',
          sourceUrl: 'https://blog.vllm.ai/',
          evidence: [
            {
              title: 'vLLM PagedAttention & Disaggregated Serving Notes',
              kind: 'paper',
              detail: 'Production throughput and memory-efficiency benchmarks',
              date: '2025',
            },
          ],
          readTime: '6 min',
          tag: 'INFRASTRUCTURE',
          isLead: true,
        },
        {
          id: 'p3-indie-tools',
          headline: 'Local-First Coding Agents Gain Traction Among Privacy-Sensitive Teams',
          summary:
            'Engineering orgs increasingly prefer local CLI workflows and on-prem model endpoints over cloud-indexed repositories.',
          source: 'Ollama & Local Inference Ecosystem',
          sourceUrl: 'https://github.com/ollama/ollama',
          evidence: [
            {
              title: 'Ollama Local Runtime Release Ledger',
              kind: 'filing',
              detail: 'Local quantized model runner adoption & API specs',
              date: '2025–2026',
            },
          ],
          readTime: '5 min',
          tag: 'LOCAL-FIRST',
        },
        {
          id: 'p3-eu-seed',
          headline: 'Sovereign AI Compute Programs Expand Public GPU Grants for Researchers',
          summary:
            'Academic and seed-stage labs across Europe and North America gain non-dilutive cluster allocations via national AI research clouds.',
          source: 'NAIRR Pilot Program',
          sourceUrl: 'https://nairrpilot.org/',
          evidence: [
            {
              title: 'National AI Research Resource Pilot',
              kind: 'filing',
              detail: 'Public compute allocation guidelines for open research',
              date: '2025',
            },
          ],
          readTime: '4 min',
          tag: 'GRANTS & COMPUTE',
        },
      ],
      classifieds: [
        {
          id: 'p3-box-deadline',
          kind: 'DEADLINE',
          kicker: 'GRANT BATCH · AI GRANT',
          title: 'AI Grant — $250K Uncapped Compute & Cash for Open Builders',
          detail:
            'For open-source systems, developer tools, and applied inference startups.',
          meta: 'Rolling Review · San Francisco',
          href: 'https://aigrant.org',
        },
        {
          id: 'p3-box-classified',
          kind: 'CLASSIFIED',
          kicker: 'SPONSORED PRINT SLOT',
          title: 'Reserve This Broadsheet Box for Your Developer Tool or Lab',
          detail:
            'High-signal print placement read by systems & AI engineers.',
          meta: 'Edition Sponsor · Slot #03',
          isSponsorSlot: true,
        },
      ],
    },
    {
      pageNumber: 4,
      beat: 'Systems, Hardware & OSS',
      mode: 'news-beat',
      maxBoxes: 2,
      stories: [
        {
          id: 'p4-flash2',
          headline: 'Online Softmax Rescaling Keeps Attention Inside On-Chip SRAM',
          subhead:
            'Reordering loops and partitioning across thread blocks doubles A100 utilization to 230 TFLOPs/s.',
          summary:
            'Rather than materializing an N×N attention matrix in slow HBM, FlashAttention-2 streams K/V tiles through fast SRAM and rescales running exponentials on the fly.',
          source: 'arXiv:2307.08691 · Tri Dao',
          sourceUrl: 'https://arxiv.org/abs/2307.08691',
          evidence: [
            {
              title: 'FlashAttention-2: Faster Attention with Better Parallelism',
              kind: 'paper',
              detail: 'IO-aware SRAM tiling & work partitioning across warps',
              date: 'Jul 2023',
            },
          ],
          readTime: '7 min',
          tag: 'GPU KERNELS',
          isLead: true,
        },
        {
          id: 'p4-triton',
          headline: 'Triton Compiler Lowers Barrier for Custom Fused Attention & FP8 Kernels',
          summary:
            'Python-authored block-level GPU kernels let small systems teams match hand-tuned CUDA C++ throughput.',
          source: 'OpenAI Triton',
          sourceUrl: 'https://github.com/triton-lang/triton',
          evidence: [
            {
              title: 'Triton Language & Compiler Repository',
              kind: 'filing',
              detail: 'Block-level GPU kernel compiler & fused kernel benchmarks',
              date: '2025',
            },
          ],
          readTime: '5 min',
          tag: 'COMPILERS',
        },
        {
          id: 'p4-rust-oss',
          headline: 'Zero-Copy Rust Tokenizers Cut Batch Preprocessing Overhead Across Multi-Node Jobs',
          summary:
            'Memory-mapped vocabularies and SIMD byte-pair merging eliminate CPU bottlenecks on distributed training runs.',
          source: 'HuggingFace Tokenizers',
          sourceUrl: 'https://github.com/huggingface/tokenizers',
          evidence: [
            {
              title: 'HuggingFace Fast Rust Tokenizers',
              kind: 'filing',
              detail: 'SIMD BPE implementation & throughput benchmarks',
              date: '2025',
            },
          ],
          readTime: '5 min',
          tag: 'OPEN SOURCE',
        },
      ],
      classifieds: [
        {
          id: 'p4-box-wanted',
          kind: 'WANTED',
          kicker: 'WANTED · OPEN KERNEL',
          title: 'FP8 Block-Quantization Kernel Support for Hopper TMA',
          detail:
            'Looking for a clean Triton implementation matching cuBLASLt numerical tolerance (<1e-3).',
          meta: 'Triton Lang · GitHub',
          href: 'https://github.com/triton-lang/triton',
        },
        {
          id: 'p4-box-spotlight',
          kind: 'SPOTLIGHT',
          kicker: 'RESEARCH STUDIO · LIVE',
          title: 'Inspect FlashAttention-2 SRAM Tiling & Live Memory Savings',
          detail:
            'Interactive 3D block diagram + Triton online-softmax code bridge.',
          meta: 'Open in Research Studio →',
          href: '/?mode=research',
        },
      ],
    },
    {
      pageNumber: 5,
      beat: 'Policy & Security',
      mode: 'news-beat',
      maxBoxes: 2,
      stories: [
        {
          id: 'p5-sandboxes',
          headline: 'Agentic Code Runners Drive Adoption of Firecracker MicroVM Isolation',
          subhead:
            'Standard shared-kernel containers prove insufficient when autonomous coding agents execute untrusted code.',
          summary:
            'Cloud sandboxes are migrating tool-executing agents into hardware-virtualized microVMs and strict seccomp-bpf policies to block SSRF and host-socket probing.',
          source: 'Firecracker MicroVM · AWS Open Source',
          sourceUrl: 'https://github.com/firecracker-microvm/firecracker',
          evidence: [
            {
              title: 'Firecracker Secure Multi-Tenant MicroVMs',
              kind: 'paper',
              detail: 'KVM-based isolation architecture for untrusted workloads',
              date: '2025',
            },
          ],
          readTime: '7 min',
          tag: 'AGENT SECURITY',
          isLead: true,
        },
        {
          id: 'p5-provenance',
          headline: 'EU AI Act Transparency & Systemic Risk Obligations Enter Phased Enforcement',
          summary:
            'General-purpose model providers face mandatory training-data summaries, copyright policies, and adversarial red-team documentation.',
          source: 'European Commission AI Office',
          sourceUrl: 'https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai',
          evidence: [
            {
              title: 'EU Artificial Intelligence Act Framework',
              kind: 'filing',
              detail: 'Official GPAI transparency and systemic-risk obligations',
              date: '2024–2026',
            },
          ],
          readTime: '5 min',
          tag: 'AI GOVERNANCE',
        },
        {
          id: 'p5-supply-chain',
          headline: 'Safetensors Replaces Pickle as Default Format to Prevent Weight Deserialization Attacks',
          summary:
            'Zero-copy tensor headers eliminate arbitrary Python code execution risks when loading community model checkpoints.',
          source: 'HuggingFace Safetensors',
          sourceUrl: 'https://github.com/huggingface/safetensors',
          evidence: [
            {
              title: 'Safetensors Security & Format Specification',
              kind: 'filing',
              detail: 'Memory-mapped safe tensor serialization format',
              date: '2025',
            },
          ],
          readTime: '4 min',
          tag: 'SUPPLY CHAIN',
        },
      ],
      classifieds: [
        {
          id: 'p5-box-wanted',
          kind: 'WANTED',
          kicker: 'WANTED · SECURITY BOUNTY',
          title: 'Sandbox Escape Bounty: MicroVM Tool Execution Harness',
          detail:
            'Responsible disclosure reward for any host-filesystem read or metadata service leak.',
          meta: 'HackerOne Bug Bounty Directory',
          href: 'https://hackerone.com/directory/programs',
        },
        {
          id: 'p5-box-deadline',
          kind: 'DEADLINE',
          kicker: 'COMPLIANCE NOTICE · GPAI',
          title: 'EU AI Office GPAI Transparency & Risk Filing Guidelines',
          detail:
            'Applies to foundation models exceeding systemic-risk compute thresholds.',
          meta: 'EU AI Office · Official Portal',
          href: 'https://digital-strategy.ec.europa.eu/en/policies/ai-office',
        },
      ],
    },
    {
      pageNumber: 6,
      beat: 'Deep Dive Feature',
      mode: 'news-beat',
      maxBoxes: 2,
      stories: [
        {
          id: 'p6-lora-depth',
          headline: 'Why Low-Rank Subspaces Capture 99% of Fine-Tuning Adaptation',
          subhead:
            'Freezing W₀ and learning two thin matrices B·A eliminates inference overhead while slashing training VRAM.',
          summary:
            'Empirical rank sweeps show that weight updates during task adaptation have remarkably low intrinsic dimension—meaning rank r=8 adapters often match full-parameter fine-tuning.',
          source: 'arXiv:2106.09685 · Hu et al.',
          sourceUrl: 'https://arxiv.org/abs/2106.09685',
          evidence: [
            {
              title: 'LoRA: Low-Rank Adaptation of Large Language Models',
              kind: 'paper',
              detail: 'Rank ablation studies & zero-latency weight merging',
              date: 'Jun 2021',
            },
          ],
          readTime: '10 min',
          tag: 'LONG READ',
          isLead: true,
        },
        {
          id: 'p6-transformer-legacy',
          headline: 'Attention Is All You Need: How Multi-Head Self-Attention Reshaped Computing',
          summary:
            'Multi-head self-attention replaced sequential recurrence with parallelizable matrix multiplications that still anchor frontier models.',
          source: 'arXiv:1706.03762 · Vaswani et al.',
          sourceUrl: 'https://arxiv.org/abs/1706.03762',
          evidence: [
            {
              title: 'Attention Is All You Need',
              kind: 'paper',
              detail: 'Original Transformer encoder-decoder architecture',
              date: 'Jun 2017',
            },
          ],
          readTime: '8 min',
          tag: 'FOUNDATIONAL',
        },
        {
          id: 'p6-memory-wall',
          headline: 'AI and Memory Wall: Why HBM Bandwidth Bottlenecks Modern Serving',
          summary:
            'Arithmetic FLOPs scaled far faster than DRAM bandwidth over the past two decades, making data movement the defining constraint.',
          source: 'arXiv:2403.14123 · Gholami et al.',
          sourceUrl: 'https://arxiv.org/abs/2403.14123',
          evidence: [
            {
              title: 'AI and Memory Wall',
              kind: 'paper',
              detail: 'Historical scaling of compute FLOPs vs DRAM/interconnect bandwidth',
              date: 'Mar 2024',
            },
          ],
          readTime: '6 min',
          tag: 'HARDWARE ESSAY',
        },
      ],
      classifieds: [
        {
          id: 'p6-box-spotlight',
          kind: 'SPOTLIGHT',
          kicker: 'INTERACTIVE ESSAY · STUDIO',
          title: 'Explore Transformer & LoRA Architecture in 3D + PyTorch',
          detail:
            'Adjust rank r and attention temperature τ live to watch parameters and softmax weights shift.',
          meta: 'Launch Research Studio →',
          href: '/?mode=research',
        },
        {
          id: 'p6-box-classified',
          kind: 'CLASSIFIED',
          kicker: 'HARDWARE SPEC NOTE',
          title: 'NVIDIA H200 SXM Verified Spec: 141GB HBM3e @ 4.8 TB/s',
          detail:
            'Cross-checked against official NVIDIA Hopper architecture datasheet.',
          meta: 'NVIDIA Hopper Datasheet',
          href: 'https://www.nvidia.com/en-us/data-center/h200/',
        },
      ],
    },
    {
      pageNumber: 7,
      beat: 'Dispatches & Opportunities',
      mode: 'opportunities-signals',
      maxBoxes: 4,
      stories: [
        {
          id: 'p7-dispatch-1',
          headline: 'Open-Source Kernel Bounties Turn Public GitHub PRs Into Systems Hiring Pipelines',
          summary:
            'Maintainers increasingly post cash rewards on GitHub issues for Triton fusions, quantization kernels, and scheduler fixes—giving systems engineers verifiable proof of work.',
          source: 'Algora & Open Bounties',
          sourceUrl: 'https://algora.io/bounties',
          evidence: [
            {
              title: 'Open-Source Bounty Ledger',
              kind: 'filing',
              detail: 'Verified open-source issue bounties across systems & AI repos',
              date: '2025–2026',
            },
          ],
          readTime: '4 min',
          tag: 'TALENT & BOUNTIES',
          isLead: true,
        },
        {
          id: 'p7-dispatch-2',
          headline: 'Cloud GPU Spot Pricing Stabilizes for H100 SXM5 While Blackwell Capacity Tightens',
          summary:
            'Neo-cloud providers report healthy H100 availability around $2.49/hr while B200 NVL72 clusters remain gated behind long-term reservations.',
          source: 'Lambda & RunPod Pricing Index',
          sourceUrl: 'https://lambdalabs.com/service/gpu-cloud',
          evidence: [
            {
              title: 'Cloud GPU On-Demand Pricing Sheets',
              kind: 'filing',
              detail: 'Published hourly rates for H100 SXM5 and H200 instances',
              date: '2026',
            },
          ],
          readTime: '3 min',
          tag: 'COMPUTE SIGNALS',
        },
      ],
      classifieds: [
        {
          id: 'p7-bounty-1',
          kind: 'WANTED',
          kicker: 'WANTED · OPEN BOUNTIES',
          title: 'Browse Verified Open-Source Engineering Bounties',
          detail: 'Cash rewards for bug fixes, kernel optimizations, and compiler PRs.',
          meta: 'Algora · Live Bounties',
          href: 'https://algora.io/bounties',
        },
        {
          id: 'p7-deadline-1',
          kind: 'DEADLINE',
          kicker: 'HACKATHONS & CHALLENGES',
          title: 'Active AI & GPU Kernel Engineering Hackathons',
          detail: 'Build custom inference pipelines, agents, and local-first tools.',
          meta: 'Devpost · Active Tracks',
          href: 'https://devpost.com/hackathons',
        },
        {
          id: 'p7-spotlight-1',
          kind: 'SPOTLIGHT',
          kicker: 'RELEASE RADAR · INFRA',
          title: 'vLLM, PyTorch & Triton Production Release Notes',
          detail: 'Track breaking kernel flags, KV-cache defaults, and CUDA compatibility updates.',
          meta: 'GitHub Releases · Verified',
          href: 'https://github.com/vllm-project/vllm/releases',
        },
        {
          id: 'p7-classified-1',
          kind: 'CLASSIFIED',
          kicker: 'HIRING · SYSTEMS & AI',
          title: 'Open Systems & Inference Engineering Roles (HN Who’s Hiring)',
          detail: 'Direct engineering roles in Rust, CUDA, ML compilers, and distributed systems.',
          meta: 'Y Combinator · Work at a Startup',
          href: 'https://www.workatastartup.com/',
        },
      ],
    },
    {
      pageNumber: 8,
      beat: 'Classifieds & Signals',
      mode: 'opportunities-signals',
      maxBoxes: 4,
      stories: [
        {
          id: 'p8-dispatch-1',
          headline: 'From Prompt Craft to Verifiable Systems Engineering',
          summary:
            'Across eight pages of reporting, one theme held steady: durable advantage moved from clever prompts to verifiable execution loops, fast SRAM kernels, and transparent weights.',
          source: 'The Daily Circuit Editorial Board',
          sourceUrl: 'https://arxiv.org/list/cs.AI/recent',
          evidence: [
            {
              title: 'arXiv cs.AI Recent Submissions',
              kind: 'paper',
              detail: 'Primary research archive tracked by The Daily Circuit',
              date: '2026',
            },
          ],
          readTime: '4 min',
          tag: 'BACK PAGE ESSAY',
          isLead: true,
        },
        {
          id: 'p8-dispatch-2',
          headline: 'Open Datasets & Reproducible Traces Anchor Community Model Evals',
          summary:
            'Apache-2.0 reasoning traces and verified math/code benchmarks give independent teams reproducible baselines.',
          source: 'HuggingFace Datasets',
          sourceUrl: 'https://huggingface.co/datasets',
          evidence: [
            {
              title: 'HuggingFace Open Datasets Hub',
              kind: 'dataset',
              detail: 'Publicly auditable training & evaluation corpora',
              date: '2026',
            },
          ],
          readTime: '3 min',
          tag: 'COMMUNITY SIGNALS',
        },
      ],
      classifieds: [
        {
          id: 'p8-classified-role',
          kind: 'CLASSIFIED',
          kicker: 'ARCHIVE · PAPERS WITH CODE',
          title: 'Browse Reproducible Benchmarks & Official Implementations',
          detail: 'Track SOTA papers paired with verified PyTorch/JAX repositories.',
          meta: 'Papers With Code · Open',
          href: 'https://paperswithcode.com/',
        },
        {
          id: 'p8-classified-swap',
          kind: 'CLASSIFIED',
          kicker: 'DATASET DIRECTORY',
          title: 'Open Reasoning, Code & Evaluation Datasets',
          detail: 'Inspect licenses, schema cards, and community benchmarks.',
          meta: 'HuggingFace · Datasets',
          href: 'https://huggingface.co/datasets',
        },
        {
          id: 'p8-wanted-docs',
          kind: 'WANTED',
          kicker: 'EXPLORE · VISUAL LAB',
          title: 'Interactive 3D Paper Anatomy & PyTorch Sandbox',
          detail: 'Explore DeepSeek-R1, DeepSeek-V3, FlashAttention-2, Transformer, and LoRA.',
          meta: 'Daily Circuit Research Studio',
          href: '/?mode=research',
        },
        {
          id: 'p8-sponsor-slot',
          kind: 'CLASSIFIED',
          kicker: 'PRINT SPONSOR SLOT',
          title: 'Reserve This Broadsheet Box for Your Developer Tool or Lab',
          detail: 'High-signal print placement read by systems & AI engineers.',
          meta: 'Sponsor Inquiry · Telegraph Desk',
          isSponsorSlot: true,
        },
      ],
    },
  ],
};

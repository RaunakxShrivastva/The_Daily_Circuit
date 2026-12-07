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

export interface NewsStory {
  id: string;
  headline: string;
  subhead?: string;
  summary: string;
  source?: string;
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
          source: 'Mira Adeyemi · San Francisco',
          readTime: '9 min',
          tag: 'LEAD DISPATCH',
          isLead: true,
        },
        {
          id: 'p1-weights',
          headline: 'Inside the Gothenburg Lab That Gave Every Weight Away',
          summary:
            'Four years of permissive commercial releases forced competitor ablation tables to benchmark against a basement rack.',
          source: 'Tomás Berg · Gothenburg',
          readTime: '7 min',
          tag: 'OPEN WEIGHTS',
        },
        {
          id: 'p1-reasoning',
          headline: 'Rule-Based Verifiers Replace Critic Networks in Reasoning RL',
          summary:
            'Group-relative advantage scoring cuts RL memory footprints roughly in half while triggering emergent self-correction.',
          source: 'Circuit Research Desk',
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
          meta: 'vLLM · Issue #412 · Open Bounty',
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
          source: 'Dr. Elena Vance · Zurich',
          readTime: '8 min',
          tag: 'SPARSE MOE',
          isLead: true,
        },
        {
          id: 'p2-protein',
          headline: 'Two Hundred Thousand Protein Structures Assembled From Public Archives',
          summary:
            'No new wet-lab experiments and no private datasets—just deterministic folding pipelines over open sequence banks.',
          source: 'BioCompute Wire',
          readTime: '5 min',
          tag: 'AI FOR SCIENCE',
        },
        {
          id: 'p2-evals',
          headline: 'Why Static Benchmarks Saturated Six Months Ahead of Schedule',
          summary:
            'Contamination audits show frontier labs shifting toward live execution sandboxes and held-out repository patches.',
          source: 'Benchmark Desk',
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
          kicker: 'CFP CLOSES IN 6 DAYS',
          title: 'ICLR Mechanistic Interpretability & Sparse Circuits Workshop',
          detail:
            '4-page extended abstracts on attention head circuits, sparse autoencoders, and verifier dynamics.',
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
          headline: 'Inference Startups Pivot From Wrapper APIs to Speculative Silicon',
          subhead:
            'With frontier token prices falling 80% year-over-year, margin now lives in deterministic latency SLAs.',
          summary:
            'Series A rounds this quarter overwhelmingly backed teams owning custom CUDA/Triton kernels, quantized KV stores, and dedicated rack scheduling rather than generic chat wrappers.',
          source: 'Venture Desk · New York',
          readTime: '6 min',
          tag: 'CAPITAL & MARGINS',
          isLead: true,
        },
        {
          id: 'p3-indie-tools',
          headline: 'Three-Person Devtools Teams Cross $4M ARR With Local-First Agents',
          summary:
            'Developers increasingly reject cloud-indexed codebases in favor of zero-retention local CLI workflows.',
          source: 'Builder Wire · Berlin',
          readTime: '5 min',
          tag: 'INDIE SCALE',
        },
        {
          id: 'p3-eu-seed',
          headline: 'European Sovereign Compute Funds Open Direct GPU Credit Lines',
          summary:
            'Seed-stage labs in Munich, Paris, and Stockholm can now exchange equity-free vouchers for H200 cluster hours.',
          source: 'Brussels Dispatch',
          readTime: '4 min',
          tag: 'GRANTS & SEED',
        },
      ],
      classifieds: [
        {
          id: 'p3-box-deadline',
          kind: 'DEADLINE',
          kicker: 'CLOSES IN 4 DAYS · GRANT',
          title: 'AI Grant Batch — $250K Uncapped Compute & Cash',
          detail:
            'For open-source systems, developer tools, and applied inference startups.',
          meta: 'Rolling Review · San Francisco',
          href: 'https://aigrant.org',
        },
        {
          id: 'p3-box-classified',
          kind: 'CLASSIFIED',
          kicker: 'SPONSORED PRINT SLOT',
          title: 'Build With Deterministic Telemetry — Zero-Overhead Kernel Tracing',
          detail:
            'Profile Triton and CUDA warp stalls in production without slowing token generation.',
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
          source: 'Systems Desk · Stanford',
          readTime: '7 min',
          tag: 'GPU KERNELS',
          isLead: true,
        },
        {
          id: 'p4-hbm3e',
          headline: 'Spot H100 Rates Stabilize at $2.49/hr While B200 Queues Stretch',
          summary:
            'Secondary neo-cloud providers report surplus 80GB SXM5 inventory as hyperscalers hoard next-gen Blackwell racks.',
          source: 'Infra Index',
          readTime: '4 min',
          tag: 'COMPUTE MARKET',
        },
        {
          id: 'p4-rust-oss',
          headline: 'Open-Source Tokenizers Rewrite Cuts Batch Preprocessing Overhead by 6×',
          summary:
            'Zero-copy mmap vocabularies and SIMD byte-pair merging eliminate CPU bottlenecks on 128-GPU training jobs.',
          source: 'OSS Maintainers',
          readTime: '5 min',
          tag: 'OPEN SOURCE',
        },
      ],
      classifieds: [
        {
          id: 'p4-box-wanted',
          kind: 'WANTED',
          kicker: 'WANTED · $1,800 BOUNTY',
          title: 'FP8 Block-Quantization Kernel Support for Hopper TMA',
          detail:
            'Looking for a clean Triton implementation matching cuBLASLt numerical tolerance (<1e-3).',
          meta: 'OpenKernels · PR Wanted',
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
          headline: 'Agentic Code Runners Force a Rethink of Kernel-Level Isolation',
          subhead:
            'Standard Docker containers prove insufficient as autonomous coding agents probe host sockets and metadata endpoints.',
          summary:
            'Security teams are migrating tool-executing agents into Firecracker microVMs and strict seccomp-bpf jails after a wave of prompt-injected SSRF disclosures.',
          source: 'Security Desk · London',
          readTime: '7 min',
          tag: 'AGENT SECURITY',
          isLead: true,
        },
        {
          id: 'p5-provenance',
          headline: 'Regulators Demand Signed Model Cards and Training Lineage Audits',
          summary:
            'Enterprise procurement teams now require cryptographic hashes for fine-tuned adapters and evaluation datasets.',
          source: 'Policy Wire · Brussels',
          readTime: '5 min',
          tag: 'AI GOVERNANCE',
        },
        {
          id: 'p5-supply-chain',
          headline: 'Pickle Deserialization Remains Top Vector in Public Weight Mirrors',
          summary:
            'Safetensors adoption crosses 84% on major hubs, yet legacy research checkpoints continue to ship arbitrary-code loaders.',
          source: 'AppSec Brief',
          readTime: '4 min',
          tag: 'SUPPLY CHAIN',
        },
      ],
      classifieds: [
        {
          id: 'p5-box-wanted',
          kind: 'WANTED',
          kicker: 'WANTED · $5,000 ZERO-DAY',
          title: 'Sandbox Escape Bounty: MicroVM Tool Execution Harness',
          detail:
            'Responsible disclosure reward for any host-filesystem read or metadata service leak.',
          meta: 'Security Program · Scope v2.4',
          href: 'https://hackerone.com',
        },
        {
          id: 'p5-box-deadline',
          kind: 'DEADLINE',
          kicker: 'COMPLIANCE NOTICE · Q1',
          title: 'GPAI Transparency & Systemic Risk Filing Window',
          detail:
            'Applies to foundation models exceeding 10²⁵ FLOPs training compute.',
          meta: 'EU AI Office · Registry',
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
          source: 'Architecture Essay',
          readTime: '10 min',
          tag: 'LONG READ',
          isLead: true,
        },
        {
          id: 'p6-transformer-legacy',
          headline: 'Nine Years After "Attention Is All You Need": What Actually Changed?',
          summary:
            'Multi-head self-attention survived intact, while positional encodings, normalization placement, and KV compression evolved around it.',
          source: 'Editorial Desk',
          readTime: '8 min',
          tag: 'RETROSPECTIVE',
        },
        {
          id: 'p6-memory-wall',
          headline: 'The Memory Wall Is Now the Only Wall That Matters in AI Systems',
          summary:
            'Compute FLOPs scaled 100× faster than HBM bandwidth, making every modern breakthrough an exercise in data locality.',
          source: 'Systems Essay',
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
          kicker: 'CORRECTIONS & CLARIFICATIONS',
          title: 'Vol. XXIV Print Note: H200 SXM Bandwidth Figure',
          detail:
            'Yesterday’s brief listed H200 memory at 4.1 TB/s; the verified HBM3e spec is 4.8 TB/s.',
          meta: 'Standards & Audit Desk',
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
          headline: 'Open-Source Kernel Bounties Surge 3× as Labs Compete for Systems Talent',
          summary:
            'Maintainers increasingly post cash rewards on GitHub issues for Triton fusions, quantization kernels, and scheduler fixes—turning public PRs into direct hiring pipelines.',
          source: 'Opportunities Desk',
          readTime: '4 min',
          tag: 'TALENT & BOUNTIES',
          isLead: true,
        },
        {
          id: 'p7-dispatch-2',
          headline: 'Compute Weather Report: Spot H100 Surplus vs Blackwell Lead Times',
          summary:
            'Lambda, Crusoe, and RunPod report healthy H100 availability ($2.49/hr) while B200 NVL72 clusters remain gated behind multi-quarter reservations.',
          source: 'GPU Market Desk',
          readTime: '3 min',
          tag: 'COMPUTE SIGNALS',
        },
      ],
      classifieds: [
        {
          id: 'p7-bounty-1',
          kind: 'WANTED',
          kicker: 'WANTED · $3,000 REWARD',
          title: 'FlashDecoding Speculative Draft-Tree Verification Kernel',
          detail: 'Must support batched top-k tree masks in Triton >= 3.0.',
          meta: 'Inference OSS · Issue #89',
          href: 'https://github.com',
        },
        {
          id: 'p7-deadline-1',
          kind: 'DEADLINE',
          kicker: 'CLOSES IN 9 DAYS',
          title: 'Global Systems & AI Kernel Hackathon ($50K Prize Pool)',
          detail: 'Tracks for fastest 4-bit quantized decode and zero-stall TMA pipelines.',
          meta: 'Online + San Francisco',
          href: 'https://devpost.com',
        },
        {
          id: 'p7-spotlight-1',
          kind: 'SPOTLIGHT',
          kicker: 'TOOL SPOTLIGHT',
          title: 'Auto-Generate Any arXiv Paper Into 3D CAD + Mindmap',
          detail: 'Paste any arXiv ID in Research Studio to build interactive visuals instantly.',
          meta: 'Daily Circuit Research Lab',
          href: '/?mode=research',
        },
        {
          id: 'p7-classified-1',
          kind: 'CLASSIFIED',
          kicker: 'ROLE · SYSTEMS / CUDA',
          title: 'SEEKING: Founding Inference Engineer (Rust + CUDA)',
          detail: 'Low-latency serving runtime · $220K–$280K + equity · Remote/SF.',
          meta: 'Verified Listing · Ref #402',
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
          headline: 'Week in Review: From Prompt Craft to Verifiable Systems Engineering',
          summary:
            'Across eight pages of reporting, one theme held steady: durable advantage moved from clever prompts to verifiable execution loops, fast SRAM kernels, and transparent weights.',
          source: 'The Editors',
          readTime: '4 min',
          tag: 'BACK PAGE ESSAY',
          isLead: true,
        },
        {
          id: 'p8-dispatch-2',
          headline: 'Readers’ Telegraph: What Engineers Are Building This Sunday',
          summary:
            'Dispatches from Tokyo, Bengaluru, and Berlin highlight local-first RAG appliances, browser WebGPU inference, and small-team evaluation suites.',
          source: 'Telegraph Wire',
          readTime: '3 min',
          tag: 'COMMUNITY SIGNALS',
        },
      ],
      classifieds: [
        {
          id: 'p8-classified-role',
          kind: 'CLASSIFIED',
          kicker: 'CLASSIFIED · HIRING',
          title: 'ML Compiler Engineer — MLIR / LLVM / Triton',
          detail: 'Join a 14-person kernel team building next-gen tensor scheduling.',
          meta: 'Zurich / Hybrid · Ref #819',
        },
        {
          id: 'p8-classified-swap',
          kind: 'CLASSIFIED',
          kicker: 'NOTICE · DATASET RELEASE',
          title: 'Open 120K Verified Math & Code Reasoning Traces (Apache 2.0)',
          detail: 'Cleanly deduplicated with deterministic unit-test pass/fail labels.',
          meta: 'HuggingFace · Open Archive',
          href: 'https://huggingface.co',
        },
        {
          id: 'p8-wanted-docs',
          kind: 'WANTED',
          kicker: 'WANTED · $1,000 GRANT',
          title: 'Interactive Visualizers for Classic Distributed Systems Papers',
          detail: 'Submit Raft, Paxos, or Dynamo interactive walkthroughs for the Circuit Archive.',
          meta: 'Daily Circuit Editorial Grants',
          href: '/?mode=research',
        },
        {
          id: 'p8-sponsor-slot',
          kind: 'CLASSIFIED',
          kicker: 'ARCHIVAL SPONSOR SLOT',
          title: 'Reserve This Broadsheet Box for Your Developer Tool or Lab',
          detail: 'High-signal print placement read by systems & AI engineers.',
          meta: 'Sponsor Inquiry · Telegraph Desk',
          isSponsorSlot: true,
        },
      ],
    },
  ],
};

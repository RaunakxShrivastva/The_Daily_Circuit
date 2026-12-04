export interface ResearchPaperDeconstruction {
  id: string;
  arxivId: string;
  arxivUrl: string;
  pdfUrl: string;
  category: string;
  accent: string;
  title: string;
  authors: string;
  date: string;
  coreIdea: string;
  metricBadge: string;
  status: "verified" | "trending" | "breakthrough";
  abstractTLDR: string;
}

export const RESEARCH_PAPERS: ResearchPaperDeconstruction[] = [
  {
    id: "deepseek-r1",
    arxivId: "arXiv:2501.12948",
    arxivUrl: "https://arxiv.org/abs/2501.12948",
    pdfUrl: "https://arxiv.org/pdf/2501.12948",
    category: "Reasoning & RL",
    accent: "#E42B1A",
    title: "DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning",
    authors: "DeepSeek-AI",
    date: "Jan 2025",
    coreIdea:
      "Demonstrates that pure reinforcement learning without human-annotated reasoning trajectories induces emergent self-reflection, verification, and long chain-of-thought reasoning.",
    metricBadge: "Pure RL · Math & Code",
    status: "breakthrough",
    abstractTLDR:
      "General reasoning represents a long-standing and formidable challenge in artificial intelligence. Here we show that the reasoning abilities of LLMs can be incentivized through pure reinforcement learning (RL), obviating the need for human-labeled reasoning trajectories. The proposed RL framework facilitates the emergent development of advanced reasoning patterns, such as self-reflection, verification, and dynamic strategy adaptation.",
  },
  {
    id: "deepseek-v3",
    arxivId: "arXiv:2412.19437",
    arxivUrl: "https://arxiv.org/abs/2412.19437",
    pdfUrl: "https://arxiv.org/pdf/2412.19437",
    category: "MoE Architecture",
    accent: "#2563EB",
    title: "DeepSeek-V3 Technical Report",
    authors: "DeepSeek-AI",
    date: "Dec 2024",
    coreIdea:
      "A 671B-parameter Mixture-of-Experts model (37B active per token) combining Multi-head Latent Attention, auxiliary-loss-free load balancing, and multi-token prediction.",
    metricBadge: "671B Total · 37B Active",
    status: "breakthrough",
    abstractTLDR:
      "We present DeepSeek-V3, a strong Mixture-of-Experts (MoE) language model with 671B total parameters with 37B activated for each token. DeepSeek-V3 adopts Multi-head Latent Attention (MLA) and DeepSeekMoE architectures, pioneers an auxiliary-loss-free strategy for load balancing, and sets a multi-token prediction training objective for stronger performance.",
  },
  {
    id: "flashattention-3",
    arxivId: "arXiv:2407.08608",
    arxivUrl: "https://arxiv.org/abs/2407.08608",
    pdfUrl: "https://arxiv.org/pdf/2407.08608",
    category: "GPU Kernels",
    accent: "#16A34A",
    title: "FlashAttention-3: Fast and Accurate Attention with Asynchrony and Low-precision",
    authors: "Jay Shah, Ganesh Bikshandi, Ying Zhang et al.",
    date: "Jul 2024",
    coreIdea:
      "Overlaps Tensor Core GEMM and TMA data movement via warp-specialization and FP8 block quantization to reach up to 1.2 PFLOPs/s on H100 GPUs.",
    metricBadge: "1.5–2.0x Speedup · H100",
    status: "verified",
    abstractTLDR:
      "We develop three main techniques to speed up attention on Hopper GPUs: exploiting asynchrony of the Tensor Cores and TMA to (1) overlap overall computation and data movement via warp-specialization, (2) interleave block-wise matmul and softmax operations, and (3) block quantization and incoherent processing for FP8 low-precision.",
  },
  {
    id: "llama-3-herd",
    arxivId: "arXiv:2407.21783",
    arxivUrl: "https://arxiv.org/abs/2407.21783",
    pdfUrl: "https://arxiv.org/pdf/2407.21783",
    category: "Foundation Models",
    accent: "#D97706",
    title: "The Llama 3 Herd of Models",
    authors: "Llama Team, AI at Meta",
    date: "Jul 2024",
    coreIdea:
      "Presents the Llama 3 family up to 405B parameters with 128K context, multilinguality, tool use, and compositional multimodal integration.",
    metricBadge: "405B Dense · 128K Context",
    status: "verified",
    abstractTLDR:
      "This paper presents a new set of foundation models, called Llama 3. It is a herd of language models that natively support multilinguality, coding, reasoning, and tool usage. Our largest model is a dense Transformer with 405B parameters and a context window of up to 128K tokens.",
  },
  {
    id: "deepseek-v2",
    arxivId: "arXiv:2405.04434",
    arxivUrl: "https://arxiv.org/abs/2405.04434",
    pdfUrl: "https://arxiv.org/pdf/2405.04434",
    category: "KV Compression",
    accent: "#7C3AED",
    title: "DeepSeek-V2: A Strong, Economical, and Efficient Mixture-of-Experts Language Model",
    authors: "DeepSeek-AI",
    date: "May 2024",
    coreIdea:
      "Introduces Multi-head Latent Attention (MLA) to compress KV cache by 93.3% and boost generation throughput by 5.76x across 236B MoE parameters.",
    metricBadge: "-93.3% KV Cache · 5.76x",
    status: "verified",
    abstractTLDR:
      "DeepSeek-V2 comprises 236B total parameters, of which 21B are activated for each token, and supports a context length of 128K tokens. It adopts Multi-head Latent Attention (MLA) and DeepSeekMoE, reducing KV cache by 93.3% and boosting maximum generation throughput to 5.76 times.",
  },
  {
    id: "bitnet-158",
    arxivId: "arXiv:2402.17764",
    arxivUrl: "https://arxiv.org/abs/2402.17764",
    pdfUrl: "https://arxiv.org/pdf/2402.17764",
    category: "Quantization",
    accent: "#DC2626",
    title: "The Era of 1-bit LLMs: All Large Language Models are in 1.58 Bits",
    authors: "Shuming Ma, Hongyu Wang, Lingxiao Ma et al.",
    date: "Feb 2024",
    coreIdea:
      "Trains ternary {-1, 0, 1} weights (BitNet b1.58) that match FP16 Transformer perplexity while slashing memory, latency, and energy costs.",
    metricBadge: "1.58-bit Ternary Weights",
    status: "trending",
    abstractTLDR:
      "We introduce a 1-bit LLM variant, namely BitNet b1.58, in which every single parameter of the LLM is ternary {-1, 0, 1}. It matches the full-precision FP16 Transformer LLM with the same model size and training tokens in terms of both perplexity and end-task performance, while being significantly more cost-effective.",
  },
  {
    id: "tree-of-thoughts",
    arxivId: "arXiv:2305.10601",
    arxivUrl: "https://arxiv.org/abs/2305.10601",
    pdfUrl: "https://arxiv.org/pdf/2305.10601",
    category: "Inference Search",
    accent: "#0D9488",
    title: "Tree of Thoughts: Deliberate Problem Solving with Large Language Models",
    authors: "Shunyu Yao, Dian Yu, Jeffrey Zhao et al.",
    date: "May 2023",
    coreIdea:
      "Generalizes Chain-of-Thought into tree search over coherent reasoning steps with self-evaluation, lookahead, and backtracking.",
    metricBadge: "BFS / DFS Reasoning Search",
    status: "verified",
    abstractTLDR:
      "We introduce Tree of Thoughts (ToT), which generalizes over Chain of Thought prompting and enables exploration over coherent units of text (thoughts) that serve as intermediate steps toward problem solving, allowing LMs to look ahead or backtrack when making global decisions.",
  },
  {
    id: "attention-is-all-you-need",
    arxivId: "arXiv:1706.03762",
    arxivUrl: "https://arxiv.org/abs/1706.03762",
    pdfUrl: "https://arxiv.org/pdf/1706.03762",
    category: "Transformers",
    accent: "#EA580C",
    title: "Attention Is All You Need",
    authors: "Ashish Vaswani, Noam Shazeer, Niki Parmar et al.",
    date: "Jun 2017",
    coreIdea:
      "Proposes the Transformer architecture based solely on multi-head self-attention, eliminating recurrence and convolutions entirely.",
    metricBadge: "Foundational Transformer",
    status: "breakthrough",
    abstractTLDR:
      "We propose a new simple network architecture, the Transformer, based solely on attention mechanisms, dispensing with recurrence and convolutions entirely. Experiments on machine translation tasks show these models to be superior in quality while being more parallelizable and requiring significantly less time to train.",
  },
];

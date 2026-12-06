import type { StudioPaper } from './researchStudioPapers';

export interface SandboxParam {
  label: string;
  hint: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  unit: string;
}

export interface SandboxBar {
  label: string;
  value: number; // 0..100 normalized
  display: string;
  accent?: boolean;
}

export interface SandboxMetrics {
  bars: SandboxBar[];
  kpis: Array<{ label: string; value: string; note: string }>;
}

export interface CodeBlockMapping {
  nodeId: string;
  title: string;
  startLine: number; // 1-indexed inclusive
  endLine: number;
}

export interface PaperSandboxConfig {
  equation: string;
  equationNote: string;
  responseTitle: string;
  responseSubtitle: string;
  paramA: SandboxParam;
  paramB: SandboxParam;
  compute: (a: number, b: number) => SandboxMetrics;
  codeLanguage: string;
  codeFile: string;
  codeLines: string[];
  nodeMappings: CodeBlockMapping[];
}

export function getPaperSandboxConfig(paper: StudioPaper): PaperSandboxConfig {
  switch (paper.id) {
    case 'deepseek-r1':
      return {
        equation: 'A_i = (r_i − mean({r_1..r_G})) / (std({r_1..r_G}) + ε)   |   L_GRPO = E[min(ρ_i A_i, clip(ρ_i) A_i) − β·D_KL]',
        equationNote: 'Group-relative advantage eliminates the separate Critic model, cutting RL memory ~50%.',
        responseTitle: 'GRPO ADVANTAGE ACROSS REASONING ROLLOUTS',
        responseSubtitle: 'Each bar is one sampled <think> attempt (o₁..o₈) scored relative to the group average.',
        paramA: {
          label: 'GROUP SIZE (G)',
          hint: 'Number of parallel reasoning attempts sampled per prompt',
          min: 2,
          max: 16,
          step: 1,
          defaultValue: 8,
          unit: 'rollouts',
        },
        paramB: {
          label: 'KL PENALTY (β)',
          hint: 'Prevents the RL policy from drifting too far from the base model',
          min: 0.01,
          max: 0.2,
          step: 0.01,
          defaultValue: 0.04,
          unit: '',
        },
        compute: (g, beta) => {
          const baseRewards = [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1];
          const slice = baseRewards.slice(0, Math.round(g));
          const mean = slice.reduce((s, v) => s + v, 0) / slice.length;
          const std = Math.sqrt(slice.reduce((s, v) => s + (v - mean) ** 2, 0) / slice.length) || 0.5;
          const bars: SandboxBar[] = slice.slice(0, 8).map((r, i) => {
            const adv = (r - mean) / (std + 1e-4);
            const norm = Math.max(8, Math.min(98, 50 + adv * 26));
            return {
              label: `o_${i + 1}`,
              value: norm,
              display: `${adv >= 0 ? '+' : ''}${adv.toFixed(2)}σ`,
              accent: adv > 0,
            };
          });
          const criticSavedPct = Math.round(50 - beta * 40);
          const variance = (1 / Math.sqrt(g)).toFixed(2);
          return {
            bars,
            kpis: [
              { label: 'CRITIC MEMORY SAVED', value: `~${criticSavedPct}%`, note: 'No value network needed' },
              { label: 'GRADIENT STD ERROR', value: `${variance}σ`, note: `Across G=${Math.round(g)} rollouts` },
              { label: 'POLICY DRIFT GUARD', value: `${(beta * 100).toFixed(1)}%`, note: 'KL anchor strength' },
            ],
          };
        },
        codeLanguage: 'PyTorch · GRPO',
        codeFile: 'grpo_trainer.py',
        codeLines: [
          'def grpo_step(policy, ref_policy, prompt, G=8, beta=0.04):',
          '    # 1. Sample G reasoning rollouts (<think>...</think>)',
          '    rollouts = [policy.generate(prompt) for _ in range(G)]',
          '    # 2. Deterministic rule-based verifier (accuracy + format)',
          '    rewards = torch.tensor([verify_answer(o) for o in rollouts])',
          '    # 3. Group-relative advantage (no Critic network)',
          '    adv = (rewards - rewards.mean()) / (rewards.std() + 1e-6)',
          '    # 4. Clipped policy update with KL penalty to ref_policy',
          '    ratio = torch.exp(policy.logp(rollouts) - ref_policy.logp(rollouts))',
          '    loss = -(torch.min(ratio * adv, ratio.clamp(0.8, 1.2) * adv)).mean()',
          '    return loss + beta * kl_div(policy, ref_policy)',
        ],
        nodeMappings: [
          { nodeId: 'prompt', title: 'Verifiable Prompt', startLine: 1, endLine: 2 },
          { nodeId: 'rollouts', title: 'Group Rollouts (G)', startLine: 2, endLine: 3 },
          { nodeId: 'verifier', title: 'Rule-Based Verifier', startLine: 4, endLine: 5 },
          { nodeId: 'grpo', title: 'GRPO Advantage', startLine: 6, endLine: 7 },
          { nodeId: 'policy', title: 'Policy Update', startLine: 8, endLine: 11 },
        ],
      };

    case 'deepseek-v3':
      return {
        equation: "g'_i = s_i / Σ_{j∈TopK} s_j   (s_i = σ(u_t · e_i))   |   b_i ← b_i + γ · sign(load_avg − load_i)",
        equationNote: 'Dynamic bias b_i balances expert load without polluting the cross-entropy gradient.',
        responseTitle: 'MOE EXPERT ROUTING AFFINITY (TOP-K ACTIVE VS IDLE)',
        responseSubtitle: 'Red bars are the Top-K experts selected for this token; gray experts stay idle.',
        paramA: {
          label: 'TOP-K ROUTED (OF 256)',
          hint: 'Sparse MoE activates 1–16 experts out of 256 per token (paper default K=8)',
          min: 1,
          max: 16,
          step: 1,
          defaultValue: 8,
          unit: 'experts',
        },
        paramB: {
          label: 'BIAS UPDATE RATE (γ)',
          hint: 'Speed of load-balancing bias adjustment without auxiliary loss',
          min: 0.001,
          max: 0.02,
          step: 0.001,
          defaultValue: 0.005,
          unit: '',
        },
        compute: (k, gamma) => {
          const activePct = ((k / 256) * 100).toFixed(1);
          const activeB = (256 * 0.009 + k * 4.2).toFixed(1);
          const balanceGain = Math.min(99, Math.round(78 + gamma * 1050));
          const experts = ['E1·Code', 'E2·Math', 'E3·Logic', 'E4·Lang', 'E5·Fact', 'E6·Struct'];
          const bars: SandboxBar[] = experts.map((name, idx) => {
            const raw = idx < Math.min(6, Math.round(k)) ? 86 - idx * 8 + gamma * 400 : 18 + idx * 3;
            const clamped = Math.max(10, Math.min(98, raw));
            return {
              label: name,
              value: clamped,
              display: idx < k ? `${(clamped / 100).toFixed(2)}` : 'idle',
              accent: idx < k,
            };
          });
          return {
            bars,
            kpis: [
              { label: 'ACTIVE PARAMS / TOKEN', value: `${activeB}B`, note: `${activePct}% of 671B routed` },
              { label: 'LOAD BALANCE SCORE', value: `${balanceGain}%`, note: 'Zero auxiliary loss interference' },
              { label: 'FP8 THROUGHPUT', value: `${(1.85 - k * 0.04).toFixed(2)}x`, note: 'vs dense FP16 baseline' },
            ],
          };
        },
        codeLanguage: 'PyTorch · Auxiliary-Loss-Free MoE',
        codeFile: 'deepseek_moe_router.py',
        codeLines: [
          'def moe_forward(x, experts, gate_w, bias, top_k=8, gamma=0.005):',
          '    # 1. Sigmoid affinity scores + non-gradient bias term',
          '    scores = torch.sigmoid(x @ gate_w.T)',
          '    idx = torch.topk(scores + bias, k=top_k, dim=-1).indices',
          '    # 2. Renormalize weights ONLY across selected Top-K',
          '    weights = scores.gather(-1, idx)',
          '    weights = weights / (weights.sum(dim=-1, keepdim=True) + 1e-6)',
          '    # 3. Dispatch tokens to routed experts + shared expert',
          '    out = shared_expert(x) + dispatch_experts(x, experts, idx, weights)',
          '    # 4. Update load-balance bias outside autograd',
          '    bias.add_(gamma * torch.sign(target_load - measured_load))',
          '    return out',
        ],
        nodeMappings: [
          { nodeId: 'mla', title: 'MLA KV Compression', startLine: 1, endLine: 2 },
          { nodeId: 'router', title: 'Bias-Balanced Router', startLine: 2, endLine: 4 },
          { nodeId: 'experts', title: '256 Routed Experts', startLine: 5, endLine: 9 },
          { nodeId: 'fp8', title: 'FP8 Mixed Precision', startLine: 10, endLine: 11 },
          { nodeId: 'mtp', title: 'Multi-Token Output', startLine: 11, endLine: 12 },
        ],
      };

    case 'transformer':
      return {
        equation: 'Attention(Q, K, V) = softmax( (Q · K^T) / √d_k ) · V',
        equationNote: 'Scaling by 1/√d_k prevents large dot-products from saturating softmax into vanishing gradients.',
        responseTitle: 'TOKEN ATTENTION WEIGHTS · SAMPLE: "The neural circuit attends to context"',
        responseSubtitle: 'Shows how much attention % the query gives each word (token) as you change d_k or τ.',
        paramA: {
          label: 'HEAD DIM (d_k)',
          hint: 'Size of each Q/K vector — larger d_k softens dot-product spikes via 1/√d_k',
          min: 16,
          max: 256,
          step: 16,
          defaultValue: 64,
          unit: 'dims',
        },
        paramB: {
          label: 'TEMPERATURE (τ)',
          hint: 'Lower τ = sharp focus on 1 token; higher τ = spread attention evenly',
          min: 0.4,
          max: 2.0,
          step: 0.1,
          defaultValue: 1.0,
          unit: '×',
        },
        compute: (dk, tau) => {
          const tokens = ['"The"', '"neural"', '"circuit"', '"attends"', '"to"', '"context"'];
          const rawLogits = [1.1, 1.5, 2.0, 2.5, 2.9, 3.4];
          const scale = (1 / Math.sqrt(dk)) * (8 / tau);
          const exps = rawLogits.map((z) => Math.exp(z * scale));
          const sum = exps.reduce((a, b) => a + b, 0);
          const probs = exps.map((e) => e / sum);
          const entropy = -probs.reduce((s, p) => s + (p > 1e-6 ? p * Math.log2(p) : 0), 0);
          const bars: SandboxBar[] = tokens.map((tok, i) => ({
            label: tok,
            value: Math.max(6, Math.round(probs[i] * 100)),
            display: `${Math.round(probs[i] * 100)}%`,
            accent: i === probs.indexOf(Math.max(...probs)),
          }));
          return {
            bars,
            kpis: [
              { label: 'SCALE FACTOR 1/√d_k', value: (1 / Math.sqrt(dk)).toFixed(3), note: `d_k = ${dk}` },
              { label: 'ATTENTION ENTROPY', value: `${entropy.toFixed(2)} bits`, note: entropy < 1.8 ? 'Sharp focus' : 'Broad context' },
              { label: 'PEAK TOKEN WEIGHT', value: `${Math.round(Math.max(...probs) * 100)}%`, note: 'Softmax concentration' },
            ],
          };
        },
        codeLanguage: 'PyTorch · Multi-Head Attention',
        codeFile: 'transformer_attention.py',
        codeLines: [
          'def scaled_dot_product_attention(Q, K, V, mask=None):',
          '    # 1. Compute pairwise Query-Key dot products',
          '    d_k = Q.size(-1)',
          '    scores = (Q @ K.transpose(-2, -1)) / math.sqrt(d_k)',
          '    # 2. Optional causal mask before Softmax',
          '    if mask is not None:',
          '        scores = scores.masked_fill(mask == 0, float("-inf"))',
          '    # 3. Normalize weights & aggregate Value vectors',
          '    attn = F.softmax(scores, dim=-1)',
          '    return attn @ V, attn',
        ],
        nodeMappings: [
          { nodeId: 'embed', title: 'Token + Positional Embed', startLine: 1, endLine: 2 },
          { nodeId: 'qkv', title: 'Q / K / V Projections', startLine: 2, endLine: 4 },
          { nodeId: 'softmax', title: 'Scaled Dot-Product', startLine: 4, endLine: 9 },
          { nodeId: 'ffn', title: 'Residual + FFN Block', startLine: 9, endLine: 10 },
        ],
      };

    case 'flashattention-2':
      return {
        equation: 'm_new = max(m_old, max(S_ij))   |   l_new = e^(m_old − m_new) l_old + rowsum(e^(S_ij − m_new))',
        equationNote: 'Online softmax keeps tiles in fast on-chip SRAM so the N×N matrix never touches slow HBM.',
        responseTitle: 'HBM VS ON-CHIP SRAM FOOTPRINT & GPU UTILIZATION',
        responseSubtitle: 'Compares standard O(N²) HBM allocation against tiled O(N) FlashAttention-2.',
        paramA: {
          label: 'SRAM TILE SIZE (B_c)',
          hint: 'Key/Value block size loaded into ultra-fast on-chip GPU SRAM',
          min: 32,
          max: 256,
          step: 32,
          defaultValue: 128,
          unit: 'cols',
        },
        paramB: {
          label: 'SEQUENCE LENGTH (N)',
          hint: 'Total context tokens — standard HBM grows quadratically (N²)',
          min: 1024,
          max: 16384,
          step: 1024,
          defaultValue: 4096,
          unit: 'tok',
        },
        compute: (tile, seq) => {
          const stdHbmMb = (seq * seq * 2) / (1024 * 1024);
          const flashHbmMb = (seq * 64 * 2) / (1024 * 1024);
          const hbmReduction = (stdHbmMb / Math.max(0.1, flashHbmMb)).toFixed(1);
          const sramKb = ((tile * 128 * 2) / 1024).toFixed(0);
          const tflops = Math.min(240, Math.round(135 + (tile / 256) * 85));
          const bars: SandboxBar[] = [
            { label: 'Std HBM', value: 96, display: `${stdHbmMb.toFixed(1)} MB` },
            { label: 'Flash HBM', value: Math.max(8, Math.round((flashHbmMb / stdHbmMb) * 100)), display: `${flashHbmMb.toFixed(1)} MB`, accent: true },
            { label: 'SRAM Tile', value: Math.min(95, Math.round((Number(sramKb) / 192) * 100)), display: `${sramKb} KB`, accent: true },
            { label: 'GPU Util', value: Math.round((tflops / 250) * 100), display: `${tflops} TF/s`, accent: true },
          ];
          return {
            bars,
            kpis: [
              { label: 'HBM MEMORY SAVED', value: `${hbmReduction}×`, note: 'O(N) vs O(N²) HBM' },
              { label: 'SRAM TILE FOOTPRINT', value: `${sramKb} KB`, note: `Tile B_c = ${tile}` },
              { label: 'ESTIMATED THROUGHPUT', value: `${tflops} TFLOPs/s`, note: 'A100 Tensor Core occupancy' },
            ],
          };
        },
        codeLanguage: 'Python / Triton · Online Softmax',
        codeFile: 'flash_attn_v2_kernel.py',
        codeLines: [
          'def flash_attention_tile(Q_i, K_tiles, V_tiles, scale):',
          '    # Keep running max m_i and normalizer l_i in registers',
          '    m_i = torch.full((Q_i.shape[0], 1), -float("inf"))',
          '    l_i = torch.zeros_like(m_i)',
          '    O_i = torch.zeros_like(Q_i)',
          '    for K_j, V_j in zip(K_tiles, V_tiles):',
          '        S_ij = (Q_i @ K_j.T) * scale   # computed in SRAM',
          '        m_new = torch.maximum(m_i, S_ij.max(dim=-1, keepdim=True).values)',
          '        P_ij = torch.exp(S_ij - m_new)',
          '        alpha = torch.exp(m_i - m_new)',
          '        l_i = alpha * l_i + P_ij.sum(dim=-1, keepdim=True)',
          '        O_i = alpha * O_i + P_ij @ V_j',
          '        m_i = m_new',
          '    return O_i / l_i  # single HBM write at end',
        ],
        nodeMappings: [
          { nodeId: 'hbm', title: 'HBM Global Memory', startLine: 1, endLine: 5 },
          { nodeId: 'sram', title: 'On-Chip SRAM Tile', startLine: 6, endLine: 8 },
          { nodeId: 'online', title: 'Online Softmax Rescale', startLine: 8, endLine: 11 },
          { nodeId: 'matmul', title: 'Fused Tensor Core GEMM', startLine: 12, endLine: 14 },
        ],
      };

    case 'lora':
      return {
        equation: 'h = W_0 x + ΔW x = W_0 x + (α / r) · B · (A · x)     [A ∈ R^{r×k}, B ∈ R^{d×r}]',
        equationNote:
          'Freezing W_0 and training only low-rank A and B cuts trainable parameters by >99% with zero inference latency after merging.',
        responseTitle: 'PARAMETER & ADAPTER SCALE COMPARISON',
        responseSubtitle:
          'Compares frozen full matrix W₀ (16.8M) against trainable low-rank matrices A & B.',
        paramA: {
          label: 'LORA RANK (r)',
          hint: 'Bottleneck rank of A and B — higher rank = more capacity & trainable params',
          min: 1,
          max: 64,
          step: 1,
          defaultValue: 8,
          unit: 'rank',
        },
        paramB: {
          label: 'SCALING (α)',
          hint: 'Controls how strongly the LoRA adapter delta (α/r)·BA affects W₀',
          min: 4,
          max: 64,
          step: 4,
          defaultValue: 16,
          unit: 'alpha',
        },
        compute: (r, alpha) => {
          const d = 4096;
          const fullParams = d * d;
          const loraParams = 2 * d * r;
          const pct = ((loraParams / fullParams) * 100).toFixed(2);
          const scale = (alpha / r).toFixed(2);
          const vramGb = (14.2 + r * 0.08).toFixed(1);
          const bars: SandboxBar[] = [
            { label: 'Full W_0', value: 100, display: '16.8M' },
            {
              label: `Rank r=${r}`,
              value: Math.max(6, Math.min(95, (r / 64) * 90)),
              display: `${(loraParams / 1000).toFixed(1)}K`,
              accent: true,
            },
            {
              label: 'Scale α/r',
              value: Math.min(96, Math.round((alpha / r) * 18)),
              display: `${scale}×`,
              accent: true,
            },
            { label: 'Merge Cost', value: 8, display: '0 ms', accent: true },
          ];
          return {
            bars,
            kpis: [
              { label: 'TRAINABLE PARAMS', value: `${pct}%`, note: `${(loraParams / 1000).toFixed(1)}K vs 16.8M` },
              { label: 'ADAPTER SCALE α/r', value: `${scale}×`, note: `α=${alpha}, r=${r}` },
              { label: 'EST. TRAIN VRAM', value: `${vramGb} GB`, note: '7B model @ BF16' },
            ],
          };
        },
        codeLanguage: 'PyTorch · Low-Rank Adapter',
        codeFile: 'lora_linear.py',
        codeLines: [
          'class LoRALinear(nn.Module):',
          '    def __init__(self, W_0, r=8, alpha=16):',
          '        super().__init__()',
          '        self.W_0 = W_0.requires_grad_(False)  # frozen backbone',
          '        self.A = nn.Parameter(torch.randn(r, W_0.in_features) * 0.01)',
          '        self.B = nn.Parameter(torch.zeros(W_0.out_features, r))',
          '        self.scale = alpha / r',
          '    def forward(self, x):',
          '        base = F.linear(x, self.W_0)',
          '        delta = F.linear(F.linear(x, self.A), self.B) * self.scale',
          '        return base + delta  # mergeable: W_0 + scale * (B @ A)',
        ],
        nodeMappings: [
          { nodeId: 'frozen', title: 'Frozen Backbone W_0', startLine: 4, endLine: 4 },
          { nodeId: 'lora_a', title: 'Down-Project A', startLine: 5, endLine: 5 },
          { nodeId: 'lora_b', title: 'Up-Project B', startLine: 6, endLine: 7 },
          { nodeId: 'merge', title: 'Merged Output', startLine: 9, endLine: 11 },
        ],
      };

    default: {
      const formulas = paper.nodes
        .map((n) => n.formula)
        .filter(Boolean)
        .slice(0, 3)
        .join('   →   ');
      const safeClass =
        paper.shortTitle.replace(/[^a-zA-Z0-9]+/g, '') || 'ResearchArchitecture';
      const safeFile = `${paper.id.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}_module.py`;

      const codeLines: string[] = [
        `class ${safeClass}(nn.Module):`,
        `    """${paper.shortTitle} · ${paper.tag}"""`,
        '    def forward(self, x, scale=1.0):',
        '        h = x',
      ];
      const nodeMappings: CodeBlockMapping[] = [];
      paper.nodes.forEach((n, idx) => {
        const start = codeLines.length + 1;
        const fnName = n.id.replace(/[^a-z0-9_]/gi, '_').toLowerCase() || `stage_${idx + 1}`;
        codeLines.push(`        # ${n.label} (${n.paperRef}): ${n.formula}`);
        codeLines.push(`        h = self.${fnName}(h, scale=scale)  # ${n.tensors}`);
        nodeMappings.push({
          nodeId: n.id,
          title: n.label,
          startLine: start,
          endLine: start + 1,
        });
      });
      codeLines.push('        return h');

      return {
        equation: formulas || `${paper.shortTitle}: y = F(x; θ)`,
        equationNote: paper.coreInsight,
        responseTitle: `${paper.shortTitle.toUpperCase()} STAGE ACTIVITY & SCALING`,
        responseSubtitle:
          'Estimated stage load across each architectural block as you vary scale and damping.',
        paramA: {
          label: paper.slider.label || 'SCALE',
          hint: `Primary scaling parameter (${paper.slider.min}–${paper.slider.max} ${paper.slider.unit})`,
          min: paper.slider.min,
          max: paper.slider.max,
          step: 1,
          defaultValue: paper.slider.default,
          unit: paper.slider.unit,
        },
        paramB: {
          label: 'DAMPING / GAIN',
          hint: 'Modulates residual gain across sequential architectural blocks',
          min: 0.5,
          max: 2.0,
          step: 0.1,
          defaultValue: 1.0,
          unit: '×',
        },
        compute: (a, b) => {
          const ratio = (a - paper.slider.min) / Math.max(1, paper.slider.max - paper.slider.min);
          const bars: SandboxBar[] = paper.nodes.slice(0, 6).map((n, i) => {
            const pct = Math.max(
              14,
              Math.min(96, Math.round((38 + ratio * 42 + i * 7) * (0.7 + b * 0.2)))
            );
            return {
              label: n.label.slice(0, 12),
              value: pct,
              display: `${pct}%`,
              accent: i === paper.nodes.length - 1 || pct > 70,
            };
          });
          return {
            bars,
            kpis: [
              {
                label: paper.slider.label,
                value: `${a} ${paper.slider.unit}`.trim(),
                note: 'Synced with 3D CAD stage',
              },
              {
                label: 'PIPELINE STAGES',
                value: `${paper.nodes.length} blocks`,
                note: paper.archetype.toUpperCase(),
              },
              {
                label: 'RESIDUAL GAIN',
                value: `${b.toFixed(1)}×`,
                note: 'Active signal multiplier',
              },
            ],
          };
        },
        codeLanguage: `PyTorch · ${paper.tag}`,
        codeFile: safeFile,
        codeLines,
        nodeMappings,
      };
    }
  }
}

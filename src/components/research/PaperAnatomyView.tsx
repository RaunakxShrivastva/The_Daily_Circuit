import { useEffect, useMemo, useRef, useState } from 'react';
import type { ResearchPaperDeconstruction } from '../../data/researchPapers';

/* ============================================================================
   Shared Retina Canvas Helper
   ============================================================================ */
function setupRetinaCanvas(canvas: HTMLCanvasElement, cssW: number, cssH: number) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

function drawBlueprintGrid(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#0E0F13';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
}

/* ============================================================================
   1. GPU HBM <-> SRAM Async Kernel Canvas Simulator (FlashAttention-3)
   ============================================================================ */
function GpuKernelLab() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [precision, setPrecision] = useState<'FP16' | 'FP8'>('FP8');
  const [overlap, setOverlap] = useState(true);
  const stateRef = useRef({ precision, overlap });
  stateRef.current = { precision, overlap };

  const tflops = precision === 'FP8' ? (overlap ? 1200 : 740) : overlap ? 740 : 410;
  const utilization = precision === 'FP8' ? (overlap ? 84 : 52) : overlap ? 75 : 35;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let raf = 0;
    let t = 0;

    const render = () => {
      const w = canvas.clientWidth || 760;
      const h = 290;
      const ctx = setupRetinaCanvas(canvas, w, h);
      if (!ctx) return;

      const { precision: p, overlap: ov } = stateRef.current;
      const speed = p === 'FP8' ? 0.022 : 0.013;
      t = (t + speed) % 1;

      drawBlueprintGrid(ctx, w, h);

      const col1X = Math.max(24, w * 0.05);
      const col2X = w * 0.37;
      const col3X = w * 0.7;
      const boxW = Math.min(185, w * 0.24);

      // 1. HBM3 Memory Bank (Left)
      ctx.fillStyle = '#171922';
      ctx.strokeStyle = '#3B82F6';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(col1X, 46, boxW, 198, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#60A5FA';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('HBM3 GLOBAL MEMORY', col1X + 14, 70);
      ctx.fillStyle = '#E5E7EB';
      ctx.font = 'bold 14px Georgia';
      ctx.fillText('80 GB · 3.35 TB/s', col1X + 14, 92);

      // Stacked HBM tiles
      for (let i = 0; i < 4; i++) {
        const ty = 112 + i * 28;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(59,130,246,0.22)' : 'rgba(59,130,246,0.12)';
        ctx.strokeStyle = 'rgba(96,165,250,0.45)';
        ctx.beginPath();
        ctx.roundRect(col1X + 14, ty, boxW - 28, 20, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#93C5FD';
        ctx.font = '10px monospace';
        ctx.fillText(`Q/K/V TILE 0${i + 1}`, col1X + 24, ty + 14);
      }

      // 2. Dual Ping-Pong SRAM Buffers (Center)
      const bufAActive = ov ? t < 0.5 : t < 0.45;
      const bufBActive = ov ? t >= 0.5 : false;

      [
        { y: 46, label: 'SRAM BUFFER A (TMA)', active: bufAActive, color: '#F59E0B' },
        { y: 154, label: 'SRAM BUFFER B (TMA)', active: bufBActive, color: '#10B981' },
      ].forEach((buf, idx) => {
        ctx.fillStyle = buf.active ? '#1E1B18' : '#14151B';
        ctx.strokeStyle = buf.active ? buf.color : 'rgba(255,255,255,0.16)';
        ctx.lineWidth = buf.active ? 2 : 1.2;
        ctx.beginPath();
        ctx.roundRect(col2X, buf.y, boxW, 90, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = buf.active ? buf.color : '#9CA3AF';
        ctx.font = 'bold 10px monospace';
        ctx.fillText(buf.label, col2X + 14, buf.y + 24);
        ctx.fillStyle = '#F3F4F6';
        ctx.font = 'bold 12px Georgia';
        ctx.fillText(
          idx === 0
            ? buf.active
              ? 'Loading Next Tile…'
              : 'Ready for GEMM'
            : ov
              ? buf.active
                ? 'Ping-Pong Prefetch'
                : 'Streaming to Core'
              : 'Idle (Serial Mode)',
          col2X + 14,
          buf.y + 48
        );

        // Progress bar inside buffer
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(col2X + 14, buf.y + 62, boxW - 28, 8);
        if (buf.active) {
          ctx.fillStyle = buf.color;
          ctx.fillRect(col2X + 14, buf.y + 62, (boxW - 28) * ((t * 2) % 1), 8);
        }
      });

      // 3. Tensor Core GEMM + Softmax (Right)
      const stalled = !ov && t < 0.45;
      ctx.fillStyle = stalled ? '#241416' : '#132019';
      ctx.strokeStyle = stalled ? '#EF4444' : '#22C55E';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(col3X, 46, boxW, 198, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = stalled ? '#FCA5A5' : '#4ADE80';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(`TENSOR CORE (${p})`, col3X + 14, 70);
      ctx.fillStyle = '#F9FAFB';
      ctx.font = 'bold 15px Georgia';
      ctx.fillText(stalled ? 'STALLED (Waiting)' : 'GEMM + Softmax', col3X + 14, 94);

      // Animated systolic grid
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4; c++) {
          const gx = col3X + 16 + c * ((boxW - 44) / 4);
          const gy = 114 + r * 30;
          const pulse = !stalled && Math.sin(t * Math.PI * 6 + r + c) > 0;
          ctx.fillStyle = stalled
            ? 'rgba(239,68,68,0.18)'
            : pulse
              ? '#22C55E'
              : 'rgba(34,197,94,0.22)';
          ctx.beginPath();
          ctx.roundRect(gx, gy, 24, 20, 4);
          ctx.fill();
        }
      }

      ctx.fillStyle = stalled ? '#F87171' : '#86EFAC';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(
        stalled ? '0 TFLOPs/s (Idle)' : `${p === 'FP8' ? '1.2 PFLOPs/s' : '740 TFLOPs/s'}`,
        col3X + 14,
        226
      );

      // Animated Flying TMA Data Packets: HBM -> SRAM
      const startX = col1X + boxW;
      const midX = col2X;
      const packetCount = p === 'FP8' ? 4 : 2;
      for (let i = 0; i < packetCount; i++) {
        const pt = (t + i / packetCount) % 1;
        const targetY = ov && i % 2 === 1 ? 199 : 91;
        const px = startX + pt * (midX - startX);
        const py = 145 + (targetY - 145) * pt;
        ctx.strokeStyle = 'rgba(96,165,250,0.28)';
        ctx.beginPath();
        ctx.moveTo(startX, 145);
        ctx.lineTo(midX, targetY);
        ctx.stroke();

        ctx.fillStyle = '#60A5FA';
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Animated Packets: SRAM -> Tensor Core
      const sramEnd = col2X + boxW;
      for (let i = 0; i < 3; i++) {
        const srcY = ov && i % 2 === 1 ? 199 : 91;
        ctx.strokeStyle = stalled ? 'rgba(239,68,68,0.2)' : 'rgba(74,222,128,0.32)';
        ctx.beginPath();
        ctx.moveTo(sramEnd, srcY);
        ctx.lineTo(col3X, 145);
        ctx.stroke();

        if (!stalled) {
          const pt = (t * 1.4 + i * 0.33) % 1;
          const px = sramEnd + pt * (col3X - sramEnd);
          const py = srcY + (145 - srcY) * pt;
          ctx.fillStyle = '#4ADE80';
          ctx.beginPath();
          ctx.arc(px, py, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="rounded-lg border border-[#CEC5B3] bg-[#FAF7F0] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-[#D4CCB9]">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E42B1A]">
            Live GPU Pipeline Simulation
          </div>
          <h3 className="font-serif text-lg font-bold text-[#141210]">
            Async TMA Ping-Pong Buffering &amp; Tensor Core Overlap
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
          <span className="font-mono text-[10.5px] px-2.5 py-1 rounded-md bg-white border border-[#D4CCB9] text-[#15803D] font-bold">
            {tflops} TFLOPs/s · {utilization}% Util
          </span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        className="w-full h-[290px] rounded-md border border-[#24262F] block"
      />
      <p className="font-mono text-[10.5px] text-[#5C5447] mt-2.5">
        Toggle <strong>Async Overlap</strong> to watch Tensor Cores stall when memory is serial vs.
        staying 100% fed via ping-pong SRAM buffers.
      </p>
    </div>
  );
}

/* ============================================================================
   2. MoE Sparse Router & RL Reasoning Canvas Simulator (DeepSeek-R1/V3/V2)
   ============================================================================ */
function MoeReasoningLab({ paper }: { paper: ResearchPaperDeconstruction }) {
  const isR1 = paper.id === 'deepseek-r1';
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeK, setActiveK] = useState(isR1 ? 4 : 3);
  const [tokenIdx, setTokenIdx] = useState(0);
  const tokens = isR1
    ? ['Problem', 'Plan', 'Verify', 'Reflect', 'Answer']
    : ['Token', 'Latent', 'Route', 'Sparse', 'Decode'];

  const stateRef = useRef({ activeK, tokenIdx });
  stateRef.current = { activeK, tokenIdx };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let raf = 0;
    let t = 0;

    const render = () => {
      const w = canvas.clientWidth || 760;
      const h = 300;
      const ctx = setupRetinaCanvas(canvas, w, h);
      if (!ctx) return;

      t = (t + 0.016) % 1;
      const { activeK: k, tokenIdx: tIdx } = stateRef.current;

      drawBlueprintGrid(ctx, w, h);

      const srcX = Math.max(40, w * 0.08);
      const srcY = h / 2;
      const gateX = w * 0.32;
      const gateY = h / 2;
      const expX = w * 0.62;

      // Active experts for current token
      const activeSet = new Set<number>();
      for (let i = 0; i < k; i++) {
        activeSet.add((tIdx * 3 + i * 2 + 1) % 8);
      }

      // Draw 8 Expert Nodes on the right
      const expPositions = Array.from({ length: 8 }, (_, i) => ({
        x: expX,
        y: 30 + i * 33,
        active: activeSet.has(i),
      }));

      // Bezier links Gate -> Experts + flying token pulses
      expPositions.forEach((ep, i) => {
        ctx.strokeStyle = ep.active ? 'rgba(228, 43, 26, 0.75)' : 'rgba(255,255,255,0.08)';
        ctx.lineWidth = ep.active ? 2.2 : 1;
        ctx.beginPath();
        ctx.moveTo(gateX + 45, gateY);
        ctx.bezierCurveTo(gateX + 110, gateY, ep.x - 90, ep.y, ep.x, ep.y);
        ctx.stroke();

        if (ep.active) {
          const u = (t + i * 0.12) % 1;
          const x0 = gateX + 45,
            y0 = gateY;
          const cx1 = gateX + 110,
            cy1 = gateY;
          const cx2 = ep.x - 90,
            cy2 = ep.y;
          const x3 = ep.x,
            y3 = ep.y;
          const mt = 1 - u;
          const px =
            mt * mt * mt * x0 + 3 * mt * mt * u * cx1 + 3 * mt * u * u * cx2 + u * u * u * x3;
          const py =
            mt * mt * mt * y0 + 3 * mt * mt * u * cy1 + 3 * mt * u * u * cy2 + u * u * u * y3;
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(px, py, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Expert block
        ctx.fillStyle = ep.active ? '#1E1416' : '#14161D';
        ctx.strokeStyle = ep.active ? '#E42B1A' : 'rgba(255,255,255,0.14)';
        ctx.lineWidth = ep.active ? 1.8 : 1;
        ctx.beginPath();
        ctx.roundRect(ep.x, ep.y - 12, Math.min(180, w * 0.25), 24, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = ep.active ? '#F9FAFB' : '#6B7280';
        ctx.font = 'bold 10px monospace';
        ctx.fillText(
          `EXPERT 0${i + 1} ${ep.active ? '· ACTIVE' : '· IDLE'}`,
          ep.x + 10,
          ep.y + 3
        );
      });

      // Input Token -> Gate Router line & pulse
      ctx.strokeStyle = '#60A5FA';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(srcX + 45, srcY);
      ctx.lineTo(gateX - 45, gateY);
      ctx.stroke();
      const inPx = srcX + 45 + t * (gateX - 45 - (srcX + 45));
      ctx.fillStyle = '#60A5FA';
      ctx.beginPath();
      ctx.arc(inPx, srcY, 5, 0, Math.PI * 2);
      ctx.fill();

      // Token Emitter Node
      ctx.fillStyle = '#171E2E';
      ctx.strokeStyle = '#3B82F6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(srcX - 30, srcY - 34, 96, 68, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#93C5FD';
      ctx.font = 'bold 9px monospace';
      ctx.fillText(isR1 ? 'RL STEP' : 'TOKEN', srcX - 18, srcY - 12);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 13px Georgia';
      ctx.fillText(tokens[tIdx], srcX - 18, srcY + 10);

      // Router Gate Node
      ctx.fillStyle = '#1F1710';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(gateX - 45, gateY - 40, 90, 80, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FBBF24';
      ctx.font = 'bold 9.5px monospace';
      ctx.fillText('ROUTER', gateX - 24, gateY - 10);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 13px Georgia';
      ctx.fillText(`Top-${k}`, gateX - 22, gateY + 12);

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [isR1, tokens]);

  return (
    <div className="rounded-lg border border-[#CEC5B3] bg-[#FAF7F0] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-[#D4CCB9]">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E42B1A]">
            {isR1 ? 'RL Reasoning & Sparse Routing' : 'Live Sparse MoE Token Router'}
          </div>
          <h3 className="font-serif text-lg font-bold text-[#141210]">
            Real-Time Token Dispatch Across Experts
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {tokens.map((tok, i) => (
            <button
              key={tok}
              type="button"
              onClick={() => setTokenIdx(i)}
              className={`px-2.5 py-1 rounded-md font-mono text-[10px] border transition cursor-pointer ${
                tokenIdx === i
                  ? 'bg-[#E42B1A] text-white border-[#E42B1A]'
                  : 'bg-white text-[#141210] border-[#CEC5B3]'
              }`}
            >
              {tok}
            </button>
          ))}
        </div>
      </div>

      <canvas
        ref={canvasRef}
        className="w-full h-[300px] rounded-md border border-[#24262F] block"
      />

      <div className="mt-3 flex flex-wrap items-center gap-4">
        <span className="font-mono text-[10.5px] text-[#5C5447]">
          Active Experts (Top-k = <strong>{activeK}</strong> / 8):
        </span>
        <input
          type="range"
          min={1}
          max={6}
          step={1}
          value={activeK}
          onChange={(e) => setActiveK(Number(e.target.value))}
          className="flex-1 min-w-[160px] accent-[#E42B1A] cursor-pointer"
        />
        <span className="font-mono text-[10.5px] font-bold text-[#15803D]">
          {Math.round((1 - activeK / 8) * 100)}% Compute Saved
        </span>
      </div>
    </div>
  );
}

/* ============================================================================
   3. Attention Arcs & Heatmap Canvas Simulator (Transformer / Llama 3)
   ============================================================================ */
function AttentionMatrixLab({ paper }: { paper: ResearchPaperDeconstruction }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const words = ['The', 'neural', 'circuit', 'attends', 'to', 'context'];
  const [selectedRow, setSelectedRow] = useState(3);
  const [head, setHead] = useState(0);

  const probs = useMemo(() => {
    const weights = words.map((_, col) => Math.exp(-Math.abs(selectedRow - col) * (0.45 + head * 0.25)));
    const sum = weights.reduce((a, b) => a + b, 0);
    return weights.map((w) => w / sum);
  }, [selectedRow, head]);

  const stateRef = useRef({ selectedRow, probs });
  stateRef.current = { selectedRow, probs };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let raf = 0;
    let t = 0;

    const render = () => {
      const w = canvas.clientWidth || 760;
      const h = 260;
      const ctx = setupRetinaCanvas(canvas, w, h);
      if (!ctx) return;

      t = (t + 0.015) % 1;
      const { selectedRow: qIdx, probs: pArr } = stateRef.current;
      drawBlueprintGrid(ctx, w, h);

      const padX = 56;
      const stepX = (w - padX * 2) / (words.length - 1);
      const baseY = 210;
      const qx = padX + qIdx * stepX;

      // Attention Arcs from Query token to every Key token
      words.forEach((_, i) => {
        const kx = padX + i * stepX;
        const weight = pArr[i];
        const peakY = baseY - (40 + Math.abs(i - qIdx) * 30 + weight * 60);
        const midX = (qx + kx) / 2;

        ctx.strokeStyle = `rgba(228, 43, 26, ${(0.18 + weight * 0.82).toFixed(2)})`;
        ctx.lineWidth = 1 + weight * 5.5;
        ctx.beginPath();
        ctx.moveTo(qx, baseY - 18);
        ctx.quadraticCurveTo(midX, peakY, kx, baseY - 18);
        ctx.stroke();

        // Traveling signal orb along strong arcs
        if (weight > 0.1) {
          const u = (t + i * 0.15) % 1;
          const mt = 1 - u;
          const px = mt * mt * qx + 2 * mt * u * midX + u * u * kx;
          const py = mt * mt * (baseY - 18) + 2 * mt * u * peakY + u * u * (baseY - 18);
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(px, py, 2.5 + weight * 3, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Token pills along the bottom
      words.forEach((word, i) => {
        const x = padX + i * stepX;
        const isQ = i === qIdx;
        const weight = pArr[i];
        ctx.fillStyle = isQ ? '#E42B1A' : '#171922';
        ctx.strokeStyle = isQ ? '#FFFFFF' : `rgba(228,43,26,${(0.25 + weight * 0.75).toFixed(2)})`;
        ctx.lineWidth = isQ ? 2 : 1.4;
        ctx.beginPath();
        ctx.roundRect(x - 36, baseY - 16, 72, 32, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#F9FAFB';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(word, x, baseY + 4);

        ctx.fillStyle = '#9CA3AF';
        ctx.font = '10px monospace';
        ctx.fillText(`${Math.round(weight * 100)}%`, x, baseY + 32);
      });
      ctx.textAlign = 'left';

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="rounded-lg border border-[#CEC5B3] bg-[#FAF7F0] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-[#D4CCB9]">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E42B1A]">
            Live Self-Attention Rays ({paper.arxivId})
          </div>
          <h3 className="font-serif text-lg font-bold text-[#141210]">
            Query–Key Attention Flow Visualizer
          </h3>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {words.map((w, i) => (
            <button
              key={w}
              type="button"
              onClick={() => setSelectedRow(i)}
              className={`px-2.5 py-1 rounded-md font-mono text-[10px] border transition cursor-pointer ${
                selectedRow === i
                  ? 'bg-[#E42B1A] text-white border-[#E42B1A]'
                  : 'bg-white text-[#141210] border-[#CEC5B3]'
              }`}
            >
              {w}
            </button>
          ))}
          {[0, 1].map((h) => (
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
              H{h + 1}
            </button>
          ))}
        </div>
      </div>

      <canvas
        ref={canvasRef}
        className="w-full h-[260px] rounded-md border border-[#24262F] block"
      />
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
        <div className="grid grid-cols-4 gap-2 rounded-lg bg-[#0E0F13] p-4 border border-[#24262F]">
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
                    ? 'bg-[#15171F] text-[#4B5563] border-[#262936]'
                    : mode === '1.58-bit' && val === 1
                      ? 'bg-[#13291E] text-[#4ADE80] border-[#22C55E]'
                      : mode === '1.58-bit'
                        ? 'bg-[#2B1418] text-[#F87171] border-[#EF4444]'
                        : 'bg-[#191B24] text-[#93C5FD] border-[#3B82F6]/40'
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
   5. Tree-of-Thoughts Canvas Search Tree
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
      <div className="pb-3 mb-4 border-b border-[#D4CCB9]">
        <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E42B1A]">
          Deliberate Lookahead &amp; Backtracking
        </div>
        <h3 className="font-serif text-lg font-bold text-[#141210]">
          Interactive Thought-Tree Search Explorer
        </h3>
      </div>

      <div className="rounded-lg bg-[#0E0F13] border border-[#24262F] p-5 flex flex-col items-center gap-4">
        <div className="px-4 py-2 rounded-md bg-[#171E2E] border border-[#3B82F6] text-[#93C5FD] font-mono text-[11px]">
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
                  ? 'bg-[#13291E] text-[#F9FAFB] border-[#22C55E]'
                  : 'bg-[#171922] text-[#9CA3AF] border-white/10 hover:border-white/30'
              }`}
            >
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#F59E0B]">
                {b.score}
              </div>
              <div className="font-serif text-base font-bold mt-1 text-white">{b.label}</div>
              <p className="font-serif text-[12.5px] mt-1.5 text-[#D1D5DB]">{b.detail}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   Main PaperAnatomyView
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
      {renderInteractiveLab()}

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

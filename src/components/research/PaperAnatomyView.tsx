import { useMemo, useState } from 'react';
import type { ResearchPaperDeconstruction } from '../../data/researchPapers';
import { PaperMindMap } from './PaperMindMap';
import {
  BenchmarkChartExplorer,
  BeforeAfterDiff,
  EquationLab,
  StudyFlashcards,
} from './PaperInteractiveExtras';
import '../../lib/anatomy/iso.css';
import {
  coil,
  corners,
  cylinder,
  depthOf,
  dotGrid,
  iso,
  knurl,
  planOutline,
  radialTicks,
  ring,
  segment,
  slabOf,
  topMatrix,
  topTicks,
  type Point3,
  type Projection,
} from '../../lib/anatomy/iso-kit';
import { Dots, FaceText, IsoFigure, Line, Plate, Solid, Wire } from '../../lib/anatomy/draw';
import { useEased, useLoop } from '../../lib/anatomy/live';

const SVG_W = 540;
const SVG_H = 350;
const PROJ: Projection = { origin: [SVG_W / 2, 205], scale: 1.48, azimuth: 42, elevation: 30 };

/* ============================================================================
   RIG 1: Sparse MoE Gantry Plotter (DeepSeek-R1 / V3 / V2)
   ============================================================================ */
function IsoMoeGantryRig({ paper }: { paper: ResearchPaperDeconstruction }) {
  const isR1 = paper.id === 'deepseek-r1';
  const [activeK, setActiveK] = useState(isR1 ? 3 : 2);
  const [tokenIdx, setTokenIdx] = useState(0);
  const [hovered, setHovered] = useState(false);

  const tokens = isR1
    ? ['Problem', 'Plan', 'Verify', 'Reflect', 'Answer']
    : ['Token', 'Latent', 'Route', 'Sparse', 'Decode'];

  const explode = useEased(hovered ? 1 : 0, 14);

  const activeSet = useMemo(() => {
    const s = new Set<number>();
    for (let i = 0; i < activeK; i++) {
      s.add((tokenIdx * 3 + i * 2 + 1) % 8);
    }
    return s;
  }, [activeK, tokenIdx]);

  const primaryIdx = (tokenIdx * 3 + 1) % 8;
  const targetCol = primaryIdx % 4;
  const targetRow = Math.floor(primaryIdx / 4);
  const headX = useEased(-54 + targetCol * 36, 11);
  const headY = useEased(-22 + targetRow * 44, 11);

  const lift = explode * 24;
  const basePlan = { x: -95, y: -70, w: 190, d: 140, r: 8 };
  const footCorners = corners(basePlan, 12);

  const expertItems = useMemo(() => {
    const list: { idx: number; cx: number; cy: number; active: boolean; depth: number }[] = [];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const idx = r * 4 + c;
        const cx = -54 + c * 36;
        const cy = -22 + r * 44;
        list.push({
          idx,
          cx,
          cy,
          active: activeSet.has(idx),
          depth: depthOf([cx, cy, 12], PROJ),
        });
      }
    }
    return list.sort((a, b) => a.depth - b.depth);
  }, [activeSet]);

  const savedPct = Math.round((1 - activeK / 8) * 100);
  const ruler = topTicks(-78, 78, 6, 4, 62, 12, [4, 7], PROJ, 'x');

  return (
    <div className="space-y-3">
      {/* Visible Interactive Controls ABOVE the Plate */}
      <div className="rounded-md border border-[#CEC5B3] bg-[#F7F3EA] p-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#5C5447] mr-1">
            {isR1 ? 'RL Step:' : 'Route Token:'}
          </span>
          {tokens.map((tok, i) => (
            <button
              key={tok}
              type="button"
              onClick={() => setTokenIdx(i)}
              className={`px-2.5 py-1 rounded-[4px] font-mono text-[10.5px] border transition cursor-pointer ${
                tokenIdx === i
                  ? 'bg-[#E42B1A] text-white border-[#E42B1A]'
                  : 'bg-white text-[#141210] border-[#CEC5B3] hover:border-[#141210]'
              }`}
            >
              {tok}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 flex-1 min-w-[200px] max-w-xs">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#5C5447] whitespace-nowrap">
            Active Experts (Top-{activeK}):
          </span>
          <input
            type="range"
            min={1}
            max={6}
            step={1}
            value={activeK}
            onChange={(e) => setActiveK(Number(e.target.value))}
            className="w-full accent-[#E42B1A] cursor-pointer"
          />
        </div>
      </div>

      <div onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
        <Plate
          fig="Fig 1"
          title={isR1 ? 'Sparse RL Router & Expert Rack' : 'Lookahead Top-k Expert Gantry'}
          hint="Hover to lift gantry · Click tokens or experts"
          readout={`${activeK}/8 experts · ${savedPct}% FLOPs saved`}
          keys={[
            { mark: 'lit', label: 'Active routed expert' },
            { mark: 'raised', label: 'Idle standby expert' },
            { mark: 'red', label: 'Token dispatch probe' },
          ]}
          caption={`An overhead gantry positions its probe over the ${activeK} selected expert cylinders for "${tokens[tokenIdx]}" while ${8 - activeK} unused experts stay idle.`}
        >
          <IsoFigure width={SVG_W} height={SVG_H} label="Isometric Sparse Expert Gantry">
            {footCorners.map(([fx, fy], i) => (
              <Solid key={`foot-${i}`} paths={cylinder(fx, fy, 7, -8, 8, PROJ, 18)} tone="lo" />
            ))}

            <Solid paths={slabOf(basePlan, 0, 12, PROJ, 8, 1.5)} tone="mid" />
            <Dots
              points={corners(basePlan, 8).map(([x, y]) => iso([x, y, 12], PROJ))}
              size={1.6}
              tone="lo"
            />
            <Line d={ruler.minor} tone="faint" />
            <Line d={ruler.major} tone="mid" />

            <FaceText transform={topMatrix([-74, 52], 12.4, PROJ, 'x')} size={5} tone="mid">
              EXPERT BANK (8 UNITS)
            </FaceText>

            {expertItems.map(({ idx, cx, cy, active }) => {
              const h = active ? 34 : 18;
              return (
                <g
                  key={`exp-${idx}`}
                  className="cursor-pointer"
                  onClick={() => setTokenIdx(idx % tokens.length)}
                >
                  <Solid paths={cylinder(cx, cy, 12, 12, 5, PROJ, 24)} tone="lo" />
                  <Solid
                    paths={cylinder(cx, cy, 9.5, 17, h, PROJ, 24, 1)}
                    tone={active ? 'hi' : 'mid'}
                    halo={active}
                    lit={active}
                  />
                  <Line d={ring(cx, cy, 9.5, 17 + h * 0.5, PROJ, 24)} tone={active ? 'red' : 'faint'} />
                  <Dots
                    points={[iso([cx, cy, 17 + h], PROJ)]}
                    size={2.3}
                    tone={active ? 'hi' : 'faint'}
                    pulse={active}
                  />
                  <FaceText
                    transform={topMatrix([cx - 5, cy + 12], 12.4, PROJ, 'x')}
                    size={3.8}
                    tone={active ? 'hi' : 'mid'}
                  >
                    {`E${idx + 1}`}
                  </FaceText>
                </g>
              );
            })}

            {[
              [-84, -56],
              [84, -56],
              [-84, 56],
              [84, 56],
            ].map(([px, py], i) => (
              <Solid key={`post-${i}`} paths={cylinder(px, py, 4, 12, 56 + lift, PROJ, 16)} tone="lo" />
            ))}

            <g>
              <Line d={segment([-84, -56, 66 + lift], [84, -56, 66 + lift], PROJ)} tone="mid" />
              <Line d={segment([-84, 56, 66 + lift], [84, 56, 66 + lift], PROJ)} tone="mid" />
              <Line d={segment([headX, -56, 66 + lift], [headX, 56, 66 + lift], PROJ)} tone="hi" />

              <Solid
                paths={slabOf({ x: headX - 14, y: headY - 14, w: 28, d: 28, r: 4 }, 58 + lift, 14, PROJ, 6, 1)}
                tone="hi"
                halo
                lit
              />
              <FaceText transform={topMatrix([headX - 9, headY + 2], 72.4 + lift, PROJ, 'x')} size={4} tone="hi">
                {tokens[tokenIdx].toUpperCase()}
              </FaceText>
              <Solid
                paths={cylinder(headX, headY, 3.2, 46 + lift * 0.5, 14 + lift * 0.5, PROJ, 14)}
                tone="mid"
              />
              <Wire
                from={iso([headX, headY, 46 + lift * 0.5], PROJ)}
                to={iso([headX, headY, 49], PROJ)}
                tone="red"
                flow
              />
            </g>
          </IsoFigure>
        </Plate>
      </div>
    </div>
  );
}

/* ============================================================================
   RIG 2: Dual Ping-Pong SRAM Press & Dial Gauge (FlashAttention-3 / BitNet)
   ============================================================================ */
function IsoGpuTestStandRig({ paper }: { paper: ResearchPaperDeconstruction }) {
  const isBitNet = paper.id === 'bitnet-158';
  const [precision, setPrecision] = useState<'FP16' | 'FP8'>('FP8');
  const [overlap, setOverlap] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [phase, setPhase] = useState(0);

  const explode = useEased(hovered ? 1 : 0, 14);

  useLoop((dt) => {
    setPhase((p) => (p + dt * (precision === 'FP8' ? 3.2 : 1.9)) % (Math.PI * 2));
    return true;
  }, true);

  const tflops = precision === 'FP8' ? (overlap ? 1200 : 740) : overlap ? 740 : 410;
  const util = precision === 'FP8' ? (overlap ? 84 : 52) : overlap ? 75 : 35;

  const plungerA = overlap ? 10 + Math.sin(phase) * 8 : 10 + Math.max(0, Math.sin(phase)) * 8;
  const plungerB = overlap ? 10 - Math.sin(phase) * 8 : 2;
  const needleAngle = -Math.PI * 0.75 + (util / 100) * Math.PI * 1.5;

  const lift = explode * 24;
  const basePlan = { x: -100, y: -62, w: 200, d: 124, r: 8 };
  const ruler = topTicks(-82, 82, 6, 4, 54, 12, [4, 7], PROJ, 'x');
  const dialTicks = radialTicks(62, 0, 16, 12, 3, 60.5 + lift, [2, 4], PROJ);

  const dialC: Point3 = [62, 0, 61 + lift];
  const dialNeedleEnd: Point3 = [
    dialC[0] + Math.cos(needleAngle) * 14,
    dialC[1] + Math.sin(needleAngle) * 14,
    dialC[2] + 4,
  ];

  return (
    <div className="space-y-3">
      {/* Controls ABOVE the Plate */}
      <div className="rounded-md border border-[#CEC5B3] bg-[#F7F3EA] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#5C5447] mr-1">
            Precision &amp; Scheduling:
          </span>
          {(['FP16', 'FP8'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPrecision(p)}
              className={`px-3 py-1 rounded-[4px] font-mono text-[10.5px] border transition cursor-pointer ${
                precision === p
                  ? 'bg-[#141210] text-[#F6F1E6] border-[#141210]'
                  : 'bg-white text-[#5C5447] border-[#CEC5B3]'
              }`}
            >
              {isBitNet ? (p === 'FP8' ? '1.58-bit Ternary' : 'FP16 Dense') : p}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setOverlap((v) => !v)}
            className={`px-3 py-1 rounded-[4px] font-mono text-[10.5px] border transition cursor-pointer ${
              overlap
                ? 'bg-[#E42B1A] text-white border-[#E42B1A]'
                : 'bg-white text-[#5C5447] border-[#CEC5B3]'
            }`}
          >
            {overlap ? 'Async Ping-Pong: ON' : 'Async Ping-Pong: OFF'}
          </button>
        </div>
        <span className="font-mono text-[10.5px] font-bold text-[#15803D]">
          {tflops} TFLOPs/s · {util}% H100
        </span>
      </div>

      <div onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
        <Plate
          fig="Fig 1"
          title={isBitNet ? 'Ternary Adder Press & Gauge' : 'Dual-Buffer TMA Hydraulic Rig'}
          hint="Hover to lift dial · Toggle FP8 & Async Ping-Pong"
          readout={
            isBitNet
              ? `${precision === 'FP8' ? '1.58-bit' : 'FP16'} · ${util}% eff.`
              : `${tflops} TFLOPs/s · ${util}% H100`
          }
          keys={[
            { mark: 'blue', label: 'HBM3 Memory Feed' },
            { mark: 'green', label: 'Async Ping-Pong Buffer B' },
            { mark: 'red', label: 'Utilization Dial Needle' },
          ]}
          caption={`Left: HBM3 global memory reservoir. Center: twin ping-pong SRAM pistons oscillating out-of-phase so Tensor Cores never stall. Right: dial gauge reading ${util}% utilization.`}
        >
          <IsoFigure width={SVG_W} height={SVG_H} label="Isometric Dual-Buffer Test Stand">
            {corners(basePlan, 12).map(([fx, fy], i) => (
              <Solid key={`f-${i}`} paths={cylinder(fx, fy, 7, -8, 8, PROJ, 18)} tone="lo" />
            ))}

            <Solid paths={slabOf(basePlan, 0, 12, PROJ, 8, 1.5)} tone="mid" />
            <Dots
              points={corners(basePlan, 8).map(([x, y]) => iso([x, y, 12], PROJ))}
              size={1.6}
              tone="lo"
            />
            <Line d={ruler.minor} tone="faint" />
            <Line d={ruler.major} tone="mid" />

            <Solid paths={slabOf({ x: -84, y: -38, w: 44, d: 76, r: 5 }, 12, 42, PROJ, 6, 1.5)} tone="mid" />
            {[22, 32, 42].map((z) => (
              <Line
                key={`seam-${z}`}
                d={planOutline({ x: -84, y: -38, w: 44, d: 76, r: 5 }, z, PROJ, 6)}
                tone="faint"
              />
            ))}
            <FaceText transform={topMatrix([-76, -4], 54.4, PROJ, 'x')} size={5} tone="hi">
              HBM3
            </FaceText>

            <Wire
              from={iso([-40, -20, 26], PROJ)}
              to={iso([-18, -20, 26], PROJ)}
              tone="blue"
              flow
            />
            <Wire
              from={iso([-40, 20, 26], PROJ)}
              to={iso([-18, 20, 26], PROJ)}
              tone={overlap ? 'green' : 'faint'}
              flow={overlap}
            />

            <g className="cursor-pointer" onClick={() => setOverlap((v) => !v)}>
              <Solid paths={cylinder(0, -22, 16, 12, 24, PROJ, 28, 1)} tone="mid" />
              <Line d={coil(36, 36 + plungerA, [0, -22], 7, 4, 'x', PROJ).back} tone="faint" />
              <Solid paths={cylinder(0, -22, 10, 36 + plungerA, 10, PROJ, 24)} tone="hi" halo lit />
              <Line d={coil(36, 36 + plungerA, [0, -22], 7, 4, 'x', PROJ).front} tone="lo" />

              <Solid paths={cylinder(0, 22, 16, 12, 24, PROJ, 28, 1)} tone="mid" />
              <Line d={coil(36, 36 + plungerB, [0, 22], 7, 4, 'x', PROJ).back} tone="faint" />
              <Solid
                paths={cylinder(0, 22, 10, 36 + plungerB, 10, PROJ, 24)}
                tone={overlap ? 'hi' : 'lo'}
                halo={overlap}
                lit={overlap}
              />
              <Line d={coil(36, 36 + plungerB, [0, 22], 7, 4, 'x', PROJ).front} tone="lo" />
            </g>

            <FaceText transform={topMatrix([-18, 46], 12.4, PROJ, 'x')} size={4.5} tone="mid">
              SRAM PING-PONG
            </FaceText>

            <Solid paths={cylinder(62, 0, 7, 12, 44 + lift * 0.5, PROJ, 20)} tone="lo" />
            <g>
              <Solid paths={cylinder(62, 0, 22, 50 + lift, 10, PROJ, 32, 1.5)} tone="hi" halo lit />
              <Line d={ring(62, 0, 17, 60.5 + lift, PROJ, 32)} tone="mid" />
              <Line d={dialTicks.minor} tone="mid" />
              <Line d={dialTicks.major} tone="lo" />
              <Line d={segment(dialC, dialNeedleEnd, PROJ)} tone="red" />
              <Dots points={[iso(dialC, PROJ)]} size={2.2} tone="lo" />
            </g>
            <FaceText transform={topMatrix([46, 46], 12.4, PROJ, 'x')} size={4.5} tone="mid">
              TENSOR CORE
            </FaceText>
          </IsoFigure>
        </Plate>
      </div>
    </div>
  );
}

/* ============================================================================
   RIG 3: Tree-of-Thoughts Isometric Branching & Pruning Rig
   ============================================================================ */
function IsoTreeSearchRig({ paper }: { paper: ResearchPaperDeconstruction }) {
  const [selectedBranch, setSelectedBranch] = useState(1);
  const [hovered, setHovered] = useState(false);

  const branches = [
    { id: 0, label: 'Path A', score: '0.28 · Pruned', x: -56, h: 14, desc: 'Dead-end algebraic branch — pruned early via lookahead.' },
    { id: 1, label: 'Path B', score: '0.94 · Selected', x: 0, h: 46, desc: 'Highest-scoring thought path — expanded to final answer.' },
    { id: 2, label: 'Path C', score: '0.51 · Deferred', x: 56, h: 26, desc: 'Moderate score — kept in BFS queue for backtracking.' },
  ];

  const explode = useEased(hovered ? 1 : 0, 14);
  const lift = explode * 20;
  const basePlan = { x: -96, y: -64, w: 192, d: 128, r: 8 };
  const active = branches[selectedBranch];

  return (
    <div className="space-y-3">
      {/* Visible Branch Controls ABOVE the Plate */}
      <div className="rounded-md border border-[#CEC5B3] bg-[#F7F3EA] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#5C5447] mr-1">
            Inspect Thought Branch:
          </span>
          {branches.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setSelectedBranch(b.id)}
              className={`px-3 py-1 rounded-[4px] font-mono text-[10.5px] border transition cursor-pointer ${
                selectedBranch === b.id
                  ? 'bg-[#E42B1A] text-white border-[#E42B1A]'
                  : 'bg-white text-[#141210] border-[#CEC5B3] hover:border-[#141210]'
              }`}
            >
              {b.label} ({b.score.split('·')[0].trim()})
            </button>
          ))}
        </div>
        <span className="font-mono text-[10.5px] text-[#141210] font-semibold">
          {active.desc}
        </span>
      </div>

      <div onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
        <Plate
          fig="Fig 1"
          title="Deliberate Thought-Tree & Backtracking Rig"
          hint="Hover to lift root · Click any branch block"
          readout={`${active.label} · ${active.score}`}
          keys={[
            { mark: 'lit', label: 'Selected thought branch' },
            { mark: 'green', label: 'Active search path' },
            { mark: 'raised', label: 'Pruned / standby branch' },
          ]}
          caption={`Isometric model of ${paper.arxivId}: the Root state evaluates three candidate thought pedestals simultaneously, amplifying the highest-value path while pruning dead ends.`}
        >
          <IsoFigure width={SVG_W} height={SVG_H} label="Isometric Tree of Thoughts Rig">
            {corners(basePlan, 12).map(([fx, fy], i) => (
              <Solid key={`tf-${i}`} paths={cylinder(fx, fy, 7, -8, 8, PROJ, 18)} tone="lo" />
            ))}
            <Solid paths={slabOf(basePlan, 0, 12, PROJ, 8, 1.5)} tone="mid" />
            <Dots points={corners(basePlan, 8).map(([x, y]) => iso([x, y, 12], PROJ))} size={1.6} tone="lo" />

            {/* Root Prompt Pedestal (Back Center) */}
            <Solid paths={slabOf({ x: -26, y: -48, w: 52, d: 28, r: 5 }, 12, 24 + lift * 0.5, PROJ, 6, 1)} tone="hi" lit />
            <FaceText transform={topMatrix([-16, -32], 36.4 + lift * 0.5, PROJ, 'x')} size={5} tone="hi">
              ROOT
            </FaceText>

            {/* 3 Branching Thought Towers (Front Row) */}
            {branches.map((b) => {
              const isSel = b.id === selectedBranch;
              return (
                <g
                  key={b.id}
                  className="cursor-pointer"
                  onClick={() => setSelectedBranch(b.id)}
                >
                  <Wire
                    from={iso([0, -20, 24 + lift * 0.5], PROJ)}
                    to={iso([b.x, 22, 12 + b.h], PROJ)}
                    tone={isSel ? 'green' : 'faint'}
                    flow={isSel}
                  />
                  <Solid
                    paths={slabOf({ x: b.x - 18, y: 12, w: 36, d: 28, r: 4 }, 12, b.h, PROJ, 6, 1)}
                    tone={isSel ? 'hi' : 'mid'}
                    halo={isSel}
                    lit={isSel}
                  />
                  <Dots
                    points={[iso([b.x, 26, 12 + b.h], PROJ)]}
                    size={2.3}
                    tone={isSel ? 'hi' : 'faint'}
                    pulse={isSel}
                  />
                  <FaceText
                    transform={topMatrix([b.x - 12, 48], 12.4, PROJ, 'x')}
                    size={4.5}
                    tone={isSel ? 'hi' : 'mid'}
                  >
                    {b.label.toUpperCase()}
                  </FaceText>
                </g>
              );
            })}
          </IsoFigure>
        </Plate>
      </div>
    </div>
  );
}

/* ============================================================================
   RIG 4: Sliding Query Carriage & Calibrated Key Gauge Blocks
          (Attention Is All You Need, Llama 3)
   ============================================================================ */
function IsoAttentionCalipersRig({ paper }: { paper: ResearchPaperDeconstruction }) {
  const words = ['The', 'neural', 'circuit', 'attends', 'to', 'context'];
  const [selectedRow, setSelectedRow] = useState(3);
  const [head, setHead] = useState(0);
  const [hovered, setHovered] = useState(false);

  const explode = useEased(hovered ? 1 : 0, 14);

  const probs = useMemo(() => {
    const weights = words.map((_, col) =>
      Math.exp(-Math.abs(selectedRow - col) * (0.45 + head * 0.25))
    );
    const sum = weights.reduce((a, b) => a + b, 0);
    return weights.map((w) => w / sum);
  }, [selectedRow, head]);

  const carriageX = useEased(-70 + selectedRow * 28, 11);
  const lift = explode * 22;

  const basePlan = { x: -102, y: -64, w: 204, d: 128, r: 8 };
  const ruler = topTicks(-82, 82, 5, 4, 52, 12, [4, 7], PROJ, 'x');
  const peakPct = Math.round(Math.max(...probs) * 100);

  return (
    <div className="space-y-3">
      {/* Visible Interactive Controls ABOVE the Plate */}
      <div className="rounded-md border border-[#CEC5B3] bg-[#F7F3EA] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#5C5447] mr-1">
            Query Token:
          </span>
          {words.map((w, i) => (
            <button
              key={w}
              type="button"
              onClick={() => setSelectedRow(i)}
              className={`px-2.5 py-1 rounded-[4px] font-mono text-[10.5px] border transition cursor-pointer ${
                selectedRow === i
                  ? 'bg-[#E42B1A] text-white border-[#E42B1A]'
                  : 'bg-white text-[#141210] border-[#CEC5B3] hover:border-[#141210]'
              }`}
            >
              {w}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {[0, 1].map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setHead(h)}
              className={`px-2.5 py-1 rounded-[4px] font-mono text-[10.5px] border transition cursor-pointer ${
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

      <div onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
        <Plate
          fig="Fig 1"
          title="Sliding Query Carriage & Key Gauge Blocks"
          hint="Hover to lift carriage · Click any token or block"
          readout={`Query "${words[selectedRow]}" · Peak ${peakPct}%`}
          keys={[
            { mark: 'lit', label: 'Peak attention block' },
            { mark: 'red', label: 'Active Q·K dot-product' },
            { mark: 'raised', label: 'Key gauge blocks' },
          ]}
          caption={`The Query carriage slides to "${words[selectedRow]}" along twin steel rails while six calibrated Key gauge blocks rise in proportion to their Softmax attention weight.`}
        >
          <IsoFigure width={SVG_W} height={SVG_H} label="Isometric Attention Calipers Rig">
            {corners(basePlan, 12).map(([fx, fy], i) => (
              <Solid key={`cf-${i}`} paths={cylinder(fx, fy, 7, -8, 8, PROJ, 18)} tone="lo" />
            ))}

            <Solid paths={slabOf(basePlan, 0, 12, PROJ, 8, 1.5)} tone="mid" />
            <Dots points={dotGrid(-80, 44, 6, 1, 30, 12, PROJ)} size={1.4} tone="lo" />
            <Line d={ruler.minor} tone="faint" />
            <Line d={ruler.major} tone="mid" />

            <FaceText transform={topMatrix([-78, -46], 12.4, PROJ, 'x')} size={4.5} tone="mid">
              KEY ATTENTION GAUGE BLOCKS
            </FaceText>

            {words.map((w, i) => {
              const bx = -70 + i * 28;
              const h = 10 + Math.round(probs[i] * 56);
              const isPeak = i === selectedRow;
              return (
                <g
                  key={`blk-${w}`}
                  className="cursor-pointer"
                  onClick={() => setSelectedRow(i)}
                >
                  <Solid
                    paths={slabOf({ x: bx - 9, y: -38, w: 18, d: 24, r: 3 }, 12, h, PROJ, 6, 1)}
                    tone={isPeak ? 'hi' : 'mid'}
                    halo={isPeak}
                    lit={isPeak}
                  />
                  <FaceText
                    transform={topMatrix([bx - 7, -10], 12.4, PROJ, 'x')}
                    size={3.8}
                    tone={isPeak ? 'hi' : 'mid'}
                  >
                    {w.slice(0, 5).toUpperCase()}
                  </FaceText>
                  <Wire
                    from={iso([carriageX, 16, 28 + lift * 0.4], PROJ)}
                    to={iso([bx, -26, 12 + h], PROJ)}
                    tone={isPeak ? 'red' : 'faint'}
                    flow={isPeak}
                  />
                </g>
              );
            })}

            <Line d={segment([-86, 8, 18], [86, 8, 18], PROJ)} tone="lo" />
            <Line d={segment([-86, 28, 18], [86, 28, 18], PROJ)} tone="lo" />

            <Solid
              paths={slabOf({ x: carriageX - 13, y: 4, w: 26, d: 28, r: 4 }, 16 + lift * 0.4, 14, PROJ, 6, 1)}
              tone="hi"
              halo
              lit
            />
            <Solid paths={cylinder(carriageX, 18, 5, 30 + lift * 0.4, 8, PROJ, 20)} tone="mid" />
            <Line d={knurl(carriageX, 18, 5, 30 + lift * 0.4, 38 + lift * 0.4, 10, PROJ)} tone="lo" />
          </IsoFigure>
        </Plate>
      </div>
    </div>
  );
}

/* ============================================================================
   Main PaperAnatomyView
   ============================================================================ */
export function PaperAnatomyView({ paper }: { paper: ResearchPaperDeconstruction }) {
  const renderIsometricRig = () => {
    switch (paper.id) {
      case 'deepseek-r1':
      case 'deepseek-v3':
      case 'deepseek-v2':
        return <IsoMoeGantryRig paper={paper} />;
      case 'flashattention-3':
      case 'bitnet-158':
        return <IsoGpuTestStandRig paper={paper} />;
      case 'tree-of-thoughts':
        return <IsoTreeSearchRig paper={paper} />;
      case 'attention-is-all-you-need':
      case 'llama-3-herd':
      default:
        return <IsoAttentionCalipersRig paper={paper} />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="iso" data-theme="light">
        {renderIsometricRig()}
      </div>

      {/* Interactive Radial Paper Mind-Map & Guided Walkthrough */}
      <PaperMindMap paper={paper} />

      {/* Interactive Before vs. After Architecture Diff & Equation Lab */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BeforeAfterDiff paper={paper} />
        <EquationLab paper={paper} />
      </div>

      {/* Empirical Benchmark Explorer */}
      <BenchmarkChartExplorer paper={paper} />

      {/* Active Recall Flashcards & Cheat-Sheet Export */}
      <StudyFlashcards paper={paper} />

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

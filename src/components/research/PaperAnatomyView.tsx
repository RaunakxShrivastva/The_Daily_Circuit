import { useEffect, useState } from 'react';
import type { ResearchPaperDeconstruction } from '../../data/researchPapers';
import { fetchPaperAnatomy, type PaperAnatomyData } from '../../lib/paperAnatomy';

const KIND_STYLES: Record<string, { badge: string; stroke: string; fill: string }> = {
  input: { badge: '#2563EB', stroke: '#2563EB', fill: '#EFF6FF' },
  compute: { badge: '#E42B1A', stroke: '#E42B1A', fill: '#FEF2F2' },
  memory: { badge: '#7C3AED', stroke: '#7C3AED', fill: '#F5F3FF' },
  router: { badge: '#D97706', stroke: '#D97706', fill: '#FFFBEB' },
  output: { badge: '#15803D', stroke: '#15803D', fill: '#F0FDF4' },
};

function RadarChart({
  axes,
  activeIdx,
  onSelect,
}: {
  axes: PaperAnatomyData['radarProfile'];
  activeIdx: number;
  onSelect: (idx: number) => void;
}) {
  const n = axes.length;
  if (n < 3) return null;
  const cx = 140;
  const cy = 128;
  const maxR = 82;

  const pointAt = (idx: number, ratio: number) => {
    const angle = (idx / n) * Math.PI * 2 - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio,
    };
  };

  const rings = [0.25, 0.5, 0.75, 1];
  const polyPoints = axes
    .map((a, i) => {
      const p = pointAt(i, Math.max(0.1, Math.min(1, a.score / 100)));
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg viewBox="0 0 280 260" className="w-full max-w-[300px] mx-auto select-none">
      {/* Concentric rings */}
      {rings.map((r) => {
        const ringPts = axes
          .map((_, i) => {
            const p = pointAt(i, r);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          })
          .join(' ');
        return (
          <polygon
            key={r}
            points={ringPts}
            fill="none"
            stroke="#D4CCB9"
            strokeWidth="1"
            strokeDasharray={r < 1 ? '3 3' : undefined}
          />
        );
      })}

      {/* Axis spokes */}
      {axes.map((_, i) => {
        const end = pointAt(i, 1);
        return (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={end.x}
            y2={end.y}
            stroke="#D4CCB9"
            strokeWidth="1"
          />
        );
      })}

      {/* Data polygon */}
      <polygon
        points={polyPoints}
        fill="rgba(228, 43, 26, 0.16)"
        stroke="#E42B1A"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Interactive vertices + labels */}
      {axes.map((a, i) => {
        const pt = pointAt(i, Math.max(0.1, Math.min(1, a.score / 100)));
        const lbl = pointAt(i, 1.22);
        const isActive = i === activeIdx;
        return (
          <g
            key={a.axis}
            className="cursor-pointer"
            onMouseEnter={() => onSelect(i)}
            onClick={() => onSelect(i)}
          >
            <circle
              cx={pt.x}
              cy={pt.y}
              r={isActive ? 6 : 4.2}
              fill={isActive ? '#141210' : '#E42B1A'}
              stroke="#F7F3EA"
              strokeWidth="2"
            />
            <text
              x={lbl.x}
              y={lbl.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="8.5"
              fontFamily="monospace"
              fontWeight={isActive ? '700' : '500'}
              fill={isActive ? '#E42B1A' : '#4A4338'}
            >
              {a.axis.length > 14 ? a.axis.slice(0, 13) + '…' : a.axis}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function PaperAnatomyView({ paper }: { paper: ResearchPaperDeconstruction }) {
  const [anatomy, setAnatomy] = useState<PaperAnatomyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [activeRadar, setActiveRadar] = useState(0);
  const [sliderVal, setSliderVal] = useState<number>(32);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setActiveStep(0);
    setActiveRadar(0);

    fetchPaperAnatomy(paper)
      .then((data) => {
        if (cancelled) return;
        setAnatomy(data);
        if (data.interactiveControl) {
          setSliderVal(data.interactiveControl.defaultVal);
        }
        setLoading(false);
      })
      .catch((err: any) => {
        if (cancelled) return;
        setError(err?.message || 'Could not build visual anatomy');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [paper]);

  if (loading) {
    return (
      <div className="rounded-lg border border-[#CEC5B3] bg-[#F7F3EA] p-8 sm:p-12 text-center">
        <div className="inline-flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#5C5447]">
          <span className="w-2 h-2 rounded-full bg-[#E42B1A] animate-pulse" />
          <span>Synthesizing visual schematic &amp; empirical charts for {paper.arxivId}…</span>
        </div>
      </div>
    );
  }

  if (error || !anatomy) {
    return (
      <div className="rounded-lg border border-[#CEC5B3] bg-[#F7F3EA] p-8 text-center">
        <p className="font-mono text-[11px] uppercase tracking-wider text-[#B91C1C]">
          {error || 'Visual anatomy unavailable for this paper.'}
        </p>
      </div>
    );
  }

  const steps = anatomy.architectureFlow;
  const currentFlow = steps[activeStep] || steps[0];
  const ctrl = anatomy.interactiveControl;

  // Compute live simulator output
  const normRatio = ctrl
    ? Math.max(0.05, Math.min(1, (sliderVal - ctrl.min) / Math.max(0.0001, ctrl.max - ctrl.min)))
    : 0.5;
  const simMultiplier = ctrl
    ? ctrl.inverse
      ? (ctrl.defaultVal / Math.max(0.1, sliderVal)) * ctrl.scaleFactor
      : (sliderVal / Math.max(0.1, ctrl.defaultVal)) * ctrl.scaleFactor
    : 1;

  // SVG Schematic geometry
  const nodeW = 158;
  const nodeH = 74;
  const gapX = 44;
  const padX = 24;
  const svgW = Math.max(680, padX * 2 + steps.length * nodeW + Math.max(0, steps.length - 1) * gapX);
  const svgH = 156;

  return (
    <div className="space-y-6">
      {/* 1. Visual Interactive SVG Architecture Schematic */}
      {steps.length > 0 && (
        <div className="rounded-lg border border-[#CEC5B3] bg-[#F7F3EA] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-[#D4CCB9]">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#5C5447]">
                Interactive Architecture Schematic
              </div>
              <h3 className="font-serif text-lg font-bold text-[#141210]">
                Signal &amp; Data Flow Anatomy
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-3 font-mono text-[9.5px] uppercase tracking-wider text-[#5C5447]">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#2563EB]" /> Input
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#E42B1A]" /> Compute
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#7C3AED]" /> Memory
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#15803D]" /> Output
              </span>
            </div>
          </div>

          {/* Interactive SVG Blueprint Canvas */}
          <div className="overflow-x-auto pb-2">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full min-w-[640px] h-auto rounded-md border border-[#D4CCB9] bg-[#FAF7F0]"
            >
              <defs>
                <pattern id="archGrid" width="24" height="24" patternUnits="userSpaceOnUse">
                  <path
                    d="M 24 0 L 0 0 0 24"
                    fill="none"
                    stroke="rgba(180, 168, 148, 0.25)"
                    strokeWidth="0.7"
                  />
                </pattern>
              </defs>
              <rect width={svgW} height={svgH} fill="url(#archGrid)" />

              {/* Animated Signal Edges */}
              {steps.map((_, idx) => {
                if (idx >= steps.length - 1) return null;
                const x1 = padX + idx * (nodeW + gapX) + nodeW;
                const x2 = x1 + gapX;
                const y = svgH / 2;
                const pathId = `edge-${idx}`;
                const isLit = idx === activeStep || idx + 1 === activeStep;
                return (
                  <g key={pathId}>
                    <path
                      id={pathId}
                      d={`M ${x1} ${y} L ${x2} ${y}`}
                      fill="none"
                      stroke={isLit ? '#E42B1A' : '#9C9282'}
                      strokeWidth={isLit ? 2.4 : 1.6}
                      strokeDasharray={isLit ? undefined : '4 3'}
                    />
                    <polygon
                      points={`${x2 - 6},${y - 4} ${x2},${y} ${x2 - 6},${y + 4}`}
                      fill={isLit ? '#E42B1A' : '#9C9282'}
                    />
                    {/* Traveling signal pulse */}
                    <circle r="3.2" fill="#E42B1A">
                      <animateMotion
                        dur={`${1.4 + idx * 0.15}s`}
                        repeatCount="indefinite"
                        path={`M ${x1} ${y} L ${x2} ${y}`}
                      />
                    </circle>
                  </g>
                );
              })}

              {/* Interactive Nodes */}
              {steps.map((node, idx) => {
                const x = padX + idx * (nodeW + gapX);
                const y = (svgH - nodeH) / 2;
                const isSelected = idx === activeStep;
                const kind = node.kind && KIND_STYLES[node.kind] ? node.kind : 'compute';
                const palette = KIND_STYLES[kind];
                return (
                  <g
                    key={idx}
                    className="cursor-pointer"
                    onClick={() => setActiveStep(idx)}
                    onMouseEnter={() => setActiveStep(idx)}
                  >
                    <rect
                      x={x}
                      y={y}
                      width={nodeW}
                      height={nodeH}
                      rx="6"
                      fill={isSelected ? '#141210' : palette.fill}
                      stroke={isSelected ? '#E42B1A' : palette.stroke}
                      strokeWidth={isSelected ? 2.2 : 1.4}
                    />
                    {/* Top color bar */}
                    <rect
                      x={x}
                      y={y}
                      width={nodeW}
                      height="5"
                      rx="2"
                      fill={palette.badge}
                    />
                    <text
                      x={x + 10}
                      y={y + 21}
                      fontSize="8.5"
                      fontFamily="monospace"
                      fontWeight="700"
                      fill={isSelected ? '#F59E0B' : palette.badge}
                    >
                      {`STAGE ${node.step || String(idx + 1).padStart(2, '0')} · ${kind.toUpperCase()}`}
                    </text>
                    <text
                      x={x + 10}
                      y={y + 39}
                      fontSize="11.5"
                      fontFamily="Georgia, serif"
                      fontWeight="700"
                      fill={isSelected ? '#F6F1E6' : '#141210'}
                    >
                      {node.title.length > 18 ? node.title.slice(0, 17) + '…' : node.title}
                    </text>
                    <text
                      x={x + 10}
                      y={y + 57}
                      fontSize="9"
                      fontFamily="monospace"
                      fill={isSelected ? '#D6CFC2' : '#5C5447'}
                    >
                      {node.role.length > 22 ? node.role.slice(0, 21) + '…' : node.role}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {currentFlow && (
            <div className="mt-3 rounded-md border border-[#D4CCB9] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#E42B1A] mb-1">
                  Stage {currentFlow.step || String(activeStep + 1).padStart(2, '0')} · {currentFlow.title}
                </div>
                <p className="font-serif text-[14px] leading-relaxed text-[#2C2822]">
                  {currentFlow.detail}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. Radar Capability Polygon + Live Interactive Scaling Simulator */}
      {(anatomy.radarProfile.length >= 3 || ctrl) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Radar Chart */}
          {anatomy.radarProfile.length >= 3 && (
            <div className="rounded-lg border border-[#CEC5B3] bg-[#F7F3EA] p-5">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#5C5447]">
                Engineering Profile Polygon
              </div>
              <h3 className="font-serif text-lg font-bold text-[#141210] mb-2">
                Architectural Tradeoffs
              </h3>

              <RadarChart
                axes={anatomy.radarProfile}
                activeIdx={activeRadar}
                onSelect={setActiveRadar}
              />

              {anatomy.radarProfile[activeRadar] && (
                <div className="mt-2 rounded-md border border-[#D4CCB9] bg-white p-3">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider mb-1">
                    <span className="text-[#E42B1A] font-bold">
                      {anatomy.radarProfile[activeRadar].axis}
                    </span>
                    <span className="text-[#141210] font-bold">
                      {anatomy.radarProfile[activeRadar].score} / 100
                    </span>
                  </div>
                  <p className="font-serif text-[12.5px] text-[#2C2822]">
                    {anatomy.radarProfile[activeRadar].note}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Live Interactive Parameter Simulator */}
          {ctrl && (
            <div className="rounded-lg border border-[#CEC5B3] bg-[#F7F3EA] p-5 flex flex-col justify-between">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#5C5447]">
                  Interactive Paper Sandbox
                </div>
                <h3 className="font-serif text-lg font-bold text-[#141210] mb-3">
                  {ctrl.label} Explorer
                </h3>

                {/* Live SVG Arc Gauge */}
                <div className="flex items-center justify-center my-2">
                  <svg viewBox="0 0 220 125" className="w-[220px] h-[125px]">
                    <path
                      d="M 25 105 A 85 85 0 0 1 195 105"
                      fill="none"
                      stroke="#DDD5C5"
                      strokeWidth="14"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 25 105 A 85 85 0 0 1 195 105"
                      fill="none"
                      stroke="#E42B1A"
                      strokeWidth="14"
                      strokeLinecap="round"
                      strokeDasharray="267"
                      strokeDashoffset={(267 * (1 - normRatio)).toFixed(1)}
                    />
                    <text
                      x="110"
                      y="78"
                      textAnchor="middle"
                      fontFamily="Georgia, serif"
                      fontSize="26"
                      fontWeight="700"
                      fill="#141210"
                    >
                      {sliderVal} {ctrl.unit}
                    </text>
                    <text
                      x="110"
                      y="100"
                      textAnchor="middle"
                      fontFamily="monospace"
                      fontSize="10"
                      fill="#15803D"
                      fontWeight="700"
                    >
                      {ctrl.outputLabel}: {simMultiplier.toFixed(2)} {ctrl.outputUnit}
                    </text>
                  </svg>
                </div>

                <div className="mt-2">
                  <div className="flex justify-between font-mono text-[10px] text-[#5C5447] mb-1.5">
                    <span>
                      {ctrl.min} {ctrl.unit}
                    </span>
                    <span className="font-bold text-[#141210]">
                      Drag to simulate: {sliderVal} {ctrl.unit}
                    </span>
                    <span>
                      {ctrl.max} {ctrl.unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={ctrl.min}
                    max={ctrl.max}
                    step={ctrl.step || 1}
                    value={sliderVal}
                    onChange={(e) => setSliderVal(Number(e.target.value))}
                    className="w-full accent-[#E42B1A] cursor-pointer"
                  />
                </div>
              </div>

              <div className="mt-4 rounded-md border border-[#D4CCB9] bg-white p-3">
                <p className="font-serif text-[12.5px] text-[#2C2822] leading-relaxed">
                  {ctrl.formulaNote}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. Reported Benchmark Comparison Charts */}
      {anatomy.benchmarks.length > 0 && (
        <div className="rounded-lg border border-[#CEC5B3] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-5 border-b border-[#E5DFD3]">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#5C5447]">
                Empirical Evaluation
              </div>
              <h3 className="font-serif text-lg font-bold text-[#141210]">
                Reported Benchmark &amp; Scale Comparisons
              </h3>
            </div>
            <div className="flex items-center gap-4 font-mono text-[10px] text-[#5C5447]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#A89F91]" />
                Baseline
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#E42B1A]" />
                Proposed Paper
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {anatomy.benchmarks.map((b, idx) => {
              const maxVal = Math.max(b.baselineValue, b.paperValue, 0.0001);
              const basePct = Math.max(6, Math.round((b.baselineValue / maxVal) * 100));
              const paperPct = Math.max(6, Math.round((b.paperValue / maxVal) * 100));
              const delta =
                b.baselineValue !== 0
                  ? Math.round(((b.paperValue - b.baselineValue) / Math.abs(b.baselineValue)) * 100)
                  : 0;
              return (
                <div
                  key={idx}
                  className="rounded-md border border-[#E5DFD3] bg-[#FAF8F4] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-[14.5px] font-bold text-[#141210]">
                      {b.metric}
                    </span>
                    {delta !== 0 && (
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-xs bg-[#EFEAE0] text-[#E42B1A]">
                        {delta > 0 ? `+${delta}%` : `${delta}%`}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between font-mono text-[10.5px] text-[#5C5447]">
                      <span>{b.baselineLabel}</span>
                      <span>
                        {b.baselineValue} {b.unit}
                      </span>
                    </div>
                    <div className="h-3 w-full rounded-xs bg-[#E7E1D4] overflow-hidden">
                      <div
                        className="h-full bg-[#A89F91] transition-all duration-500"
                        style={{ width: `${basePct}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between font-mono text-[10.5px] font-semibold text-[#141210]">
                      <span>{b.paperLabel}</span>
                      <span className="text-[#E42B1A]">
                        {b.paperValue} {b.unit}
                      </span>
                    </div>
                    <div className="h-3 w-full rounded-xs bg-[#E7E1D4] overflow-hidden">
                      <div
                        className="h-full bg-[#E42B1A] transition-all duration-500"
                        style={{ width: `${paperPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Key Reported Metrics Strip */}
      {anatomy.keyMetrics.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {anatomy.keyMetrics.map((m, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-[#CEC5B3] bg-white p-4 flex flex-col justify-between"
            >
              <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6254]">
                {m.label}
              </div>
              <div className="font-serif text-2xl sm:text-[26px] font-bold text-[#141210] my-1.5 leading-tight">
                {m.value}
              </div>
              <div className="font-mono text-[10px] text-[#7A6F5D]">{m.context}</div>
            </div>
          ))}
        </div>
      )}

      {/* 5. 60-Second Executive Summary + Key Concepts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-lg border border-[#CEC5B3] bg-[#F7F3EA] p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7A6F5D] mb-1.5">
            01 · The Bottleneck
          </div>
          <p className="font-serif text-[13px] leading-relaxed text-[#141210]">
            {anatomy.overview.problem}
          </p>
        </div>
        <div className="rounded-lg border border-[#CEC5B3] bg-[#F7F3EA] p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E42B1A] mb-1.5">
            02 · Core Mechanism
          </div>
          <p className="font-serif text-[13px] leading-relaxed text-[#141210]">
            {anatomy.overview.mechanism}
          </p>
        </div>
        <div className="rounded-lg border border-[#CEC5B3] bg-[#F7F3EA] p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#15803D] mb-1.5">
            03 · Measured Impact
          </div>
          <p className="font-serif text-[13px] leading-relaxed text-[#141210]">
            {anatomy.overview.impact}
          </p>
        </div>
      </div>
    </div>
  );
}

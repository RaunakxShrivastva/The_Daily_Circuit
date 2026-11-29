import { useState, useMemo } from 'react';

interface IsometricPaperMachineProps {
  paperId: string;
  paramValues: Record<string, number>;
  activeLayer: number;
  onSelectLayer: (idx: number) => void;
}

export function IsometricPaperMachine({
  paperId,
  paramValues,
  activeLayer,
  onSelectLayer,
}: IsometricPaperMachineProps) {
  const [hoverPart, setHoverPart] = useState<string | null>(null);

  // Derive dynamic mechanical values based on controls
  const metrics = useMemo(() => {
    if (paperId === 'beam-moe') {
      const k = paramValues.experts ?? 4;
      const batch = paramValues.batch ?? 64;
      const lookahead = paramValues.lookahead ?? 12;
      const activeParams = ((k / 64) * 501 * (1 - lookahead * 0.015)).toFixed(1);
      const valvePistonOffset = Math.sin((k / 8) * Math.PI) * 18;
      const flowRate = (batch * k * 0.42).toFixed(0);
      return { activeParams, valvePistonOffset, flowRate, k, lookahead };
    }
    if (paperId === 'sparse-kv') {
      const ctx = paramValues.context ?? 64;
      const thresh = paramValues.threshold ?? 4;
      const vramSaved = ((1 - (12 / ctx) * (thresh / 5)) * 100).toFixed(0);
      const fluidLevel = Math.max(20, Math.min(100, 100 - Number(vramSaved) * 0.7));
      return { ctx, thresh, vramSaved, fluidLevel };
    }
    const depth = paramValues.depth ?? 5;
    const accept = paramValues.acceptance ?? 78;
    const effectiveSpeedup = (1 + (depth * (accept / 100)) * 0.52).toFixed(2);
    const needleAngle = -45 + (Number(effectiveSpeedup) / 4) * 90;
    return { depth, accept, effectiveSpeedup, needleAngle };
  }, [paperId, paramValues]);

  return (
    <div className="relative w-full h-[380px] sm:h-[460px] flex items-center justify-center select-none overflow-hidden rounded-2xl bg-[#0e0e11] border border-white/10 shadow-2xl">
      {/* Precision Blueprint Grid Backdrop */}
      <div 
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.25) 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Top Status Bar of the Machine */}
      <div className="absolute top-3 left-4 right-4 flex items-center justify-between font-mono text-[9px] z-20 pointer-events-none">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#30D158] animate-pulse" />
          <span className="text-[#F5F3EE]/80 uppercase tracking-widest">
            ANATOMY ENGINE v2.4 · LIVE ISOMETRIC TEST-RIG
          </span>
        </div>
        <div className="text-amber-300 font-bold tracking-wider">
          {hoverPart ? `INSPECTING: ${hoverPart.toUpperCase()}` : 'CLICK TO INSPECT COMPONENT'}
        </div>
      </div>

      {/* SVG Isometric Mechanical Illustration */}
      <svg
        viewBox="0 0 800 500"
        className="w-full h-full max-w-[760px] max-h-[460px] transition-transform duration-300"
      >
        <defs>
          <linearGradient id="metalTop" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#43454d" />
            <stop offset="50%" stopColor="#2c2d33" />
            <stop offset="100%" stopColor="#1e1f24" />
          </linearGradient>
          <linearGradient id="metalSideL" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#18191d" />
            <stop offset="100%" stopColor="#2c2d33" />
          </linearGradient>
          <linearGradient id="metalSideR" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#2a2b30" />
            <stop offset="100%" stopColor="#141518" />
          </linearGradient>
          <linearGradient id="brassValve" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f59e0b" />
            <stop offset="50%" stopColor="#b45309" />
            <stop offset="100%" stopColor="#78350f" />
          </linearGradient>
          <linearGradient id="laserBeam" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ff453a" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
          <filter id="glowLight">
            <feGaussianBlur stdDeviation="3.5" result="coloredBlur"/>
            <feMerge>
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>

        {/* 1. Heavy Baseplate on Vibration Dampeners */}
        <g id="machine-base">
          {/* Dampener feet */}
          <ellipse cx="260" cy="400" rx="34" ry="16" fill="#141518" stroke="#333" strokeWidth="1.5" />
          <ellipse cx="540" cy="400" rx="34" ry="16" fill="#141518" stroke="#333" strokeWidth="1.5" />
          <ellipse cx="400" cy="450" rx="42" ry="18" fill="#111215" stroke="#333" strokeWidth="1.5" />

          {/* Isometric Cast-Iron Plinth */}
          {/* Top Face */}
          <polygon
            points="400,260 620,340 400,420 180,340"
            fill="url(#metalTop)"
            stroke="#5c5e66"
            strokeWidth="1.5"
          />
          {/* Left Extrusion */}
          <polygon
            points="180,340 400,420 400,442 180,362"
            fill="url(#metalSideL)"
            stroke="#222"
            strokeWidth="1.5"
          />
          {/* Right Extrusion */}
          <polygon
            points="400,420 620,340 620,362 400,442"
            fill="url(#metalSideR)"
            stroke="#222"
            strokeWidth="1.5"
          />

          {/* Machine Brand Badge */}
          <polygon points="370,418 430,396 430,404 370,426" fill="#d97706" opacity="0.9" />
          <text x="382" y="415" fill="#151412" fontSize="6.5" fontFamily="monospace" fontWeight="bold">
            ARXIV:2026
          </text>
        </g>

        {/* 2. SPECIFIC MACHINE ARCHITECTURE FOR THE PAPER */}
        {paperId === 'beam-moe' && (
          <g id="beam-moe-assembly">
            {/* Guide Rail with Measurement Ticks */}
            <line x1="280" y1="290" x2="520" y2="290" stroke="#777b85" strokeWidth="3" />
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <line key={i} x1={290 + i * 36} y1="286" x2={290 + i * 36} y2="294" stroke="#d97706" strokeWidth="1.2" />
            ))}

            {/* Piston 1: Input Manifold */}
            <g
              className="cursor-pointer transition-transform"
              onClick={() => onSelectLayer(0)}
              onMouseEnter={() => setHoverPart("Linear Gating Piston (Evaluates 64 Experts)")}
              onMouseLeave={() => setHoverPart(null)}
            >
              <rect x="250" y="210" width="48" height="74" rx="6" fill="#232429" stroke={activeLayer === 0 ? "#ff453a" : "#666"} strokeWidth="2" />
              <rect x="264" y={190 + (metrics as any).valvePistonOffset} width="20" height="34" rx="3" fill="url(#brassValve)" />
              <circle cx="274" cy="245" r="14" fill="#151412" stroke="#ff453a" strokeWidth="1.5" />
              <text x="268" y="248" fill="#ff453a" fontSize="8" fontFamily="monospace" fontWeight="bold">G_i</text>
            </g>

            {/* Central 4-Way Routing Solenoid */}
            <g
              className="cursor-pointer"
              onClick={() => onSelectLayer(1)}
              onMouseEnter={() => setHoverPart("Pneumatic 4-Way Diverter (Top-k Dispatch)")}
              onMouseLeave={() => setHoverPart(null)}
            >
              <polygon
                points="400,160 460,195 400,230 340,195"
                fill={activeLayer === 1 ? "#ff453a" : "#32353d"}
                stroke="#d97706"
                strokeWidth="2"
                filter="url(#glowLight)"
              />
              {/* Diverter Pipes branching into 4 paths */}
              <line x1="400" y1="230" x2="330" y2="280" stroke="#ff453a" strokeWidth="3" strokeDasharray="4 2" />
              <line x1="400" y1="230" x2="380" y2="295" stroke="#ff453a" strokeWidth="3" strokeDasharray="4 2" />
              <line x1="400" y1="230" x2="420" y2="295" stroke="#ff453a" strokeWidth="3" strokeDasharray="4 2" />
              <line x1="400" y1="230" x2="470" y2="280" stroke="#ff453a" strokeWidth="3" strokeDasharray="4 2" />

              <text x="382" y="198" fill="#ffffff" fontSize="9" fontFamily="monospace" fontWeight="bold">
                TOP-{(metrics as any).k}
              </text>
            </g>

            {/* Piston 3: Output Weight Normalizer Head */}
            <g
              className="cursor-pointer"
              onClick={() => onSelectLayer(2)}
              onMouseEnter={() => setHoverPart("Softmax Renormalizer Chamber")}
              onMouseLeave={() => setHoverPart(null)}
            >
              <rect x="500" y="210" width="52" height="74" rx="6" fill="#232429" stroke={activeLayer === 2 ? "#30d158" : "#666"} strokeWidth="2" />
              <circle cx="526" cy="245" r="14" fill="#151412" stroke="#30d158" strokeWidth="1.5" />
              <text x="518" y="248" fill="#30d158" fontSize="8" fontFamily="monospace" fontWeight="bold">∑ W</text>
            </g>

            {/* Live Readout Digital Dial on Brass Stanchion */}
            <g transform="translate(350, 80)">
              <rect x="0" y="0" width="100" height="48" rx="8" fill="#151412" stroke="#d97706" strokeWidth="1.5" />
              <text x="12" y="18" fill="#999" fontSize="7" fontFamily="monospace">ACTIVE PARAMS</text>
              <text x="12" y="38" fill="#30d158" fontSize="16" fontFamily="monospace" fontWeight="bold">
                {(metrics as any).activeParams}B
              </text>
            </g>
          </g>
        )}

        {paperId === 'sparse-kv' && (
          <g id="sparse-kv-assembly">
            {/* Quartz Reservoir Chamber */}
            <rect x="330" y="140" width="140" height="190" rx="14" fill="rgba(255,255,255,0.04)" stroke="#60a5fa" strokeWidth="2" />
            
            {/* Dynamic Siphon Fluid Level */}
            <rect
              x="334"
              y={326 - (metrics as any).fluidLevel * 1.5}
              width="132"
              height={(metrics as any).fluidLevel * 1.5}
              rx="10"
              fill="rgba(56, 189, 248, 0.35)"
            />

            {/* Attention Sinks: Top Permanent Quartz Pins */}
            <g
              className="cursor-pointer"
              onClick={() => onSelectLayer(0)}
              onMouseEnter={() => setHoverPart("Permanent Quartz Sinks (First 4 Tokens)")}
              onMouseLeave={() => setHoverPart(null)}
            >
              {[0, 1, 2, 3].map((idx) => (
                <circle
                  key={idx}
                  cx={356 + idx * 28}
                  cy="165"
                  r="7"
                  fill="#f59e0b"
                  stroke="#fff"
                  strokeWidth="1.5"
                  filter="url(#glowLight)"
                />
              ))}
            </g>

            {/* Purge Valve Spigot below */}
            <g
              className="cursor-pointer"
              onClick={() => onSelectLayer(1)}
              onMouseEnter={() => setHoverPart("Dynamic Purge Valve (-72% VRAM Eviction)")}
              onMouseLeave={() => setHoverPart(null)}
            >
              <rect x="382" y="330" width="36" height="42" rx="4" fill="url(#brassValve)" stroke="#d97706" strokeWidth="1.5" />
              {/* Dropping evicted tokens */}
              <circle cx="400" cy="385" r="4" fill="#38bdf8" opacity="0.8" />
              <circle cx="400" cy="402" r="3" fill="#38bdf8" opacity="0.4" />
            </g>

            {/* Live Saved Gauge */}
            <g transform="translate(340, 75)">
              <rect x="0" y="0" width="120" height="46" rx="8" fill="#151412" stroke="#38bdf8" strokeWidth="1.5" />
              <text x="12" y="17" fill="#999" fontSize="7" fontFamily="monospace">VRAM REDUCTION</text>
              <text x="12" y="37" fill="#38bdf8" fontSize="16" fontFamily="monospace" fontWeight="bold">
                -{(metrics as any).vramSaved}% SAVED
              </text>
            </g>
          </g>
        )}

        {paperId === 'tree-attention' && (
          <g id="tree-attention-assembly">
            {/* Dual Mechanical Turntable Spindles */}
            <circle cx="310" cy="240" r="46" fill="#1c1d22" stroke="#eab308" strokeWidth="2" />
            <circle cx="490" cy="240" r="46" fill="#1c1d22" stroke="#22c55e" strokeWidth="2" />

            {/* Branching Escapement Gearing */}
            <g
              className="cursor-pointer"
              onClick={() => onSelectLayer(0)}
              onMouseEnter={() => setHoverPart("1B Draft Model Speculative Escapement")}
              onMouseLeave={() => setHoverPart(null)}
            >
              <circle cx="310" cy="240" r="26" fill="url(#brassValve)" />
              <line x1="310" y1="240" x2="332" y2="225" stroke="#fff" strokeWidth="2.5" />
            </g>

            {/* Verification Needle / Caliper */}
            <g
              className="cursor-pointer"
              onClick={() => onSelectLayer(2)}
              onMouseEnter={() => setHoverPart("70B Target Oracle Validation Caliper")}
              onMouseLeave={() => setHoverPart(null)}
            >
              <circle cx="490" cy="240" r="26" fill="#232429" stroke="#22c55e" strokeWidth="2" />
              <line
                x1="490"
                y1="240"
                x2={490 + Math.cos(((metrics as any).needleAngle * Math.PI) / 180) * 32}
                y2={240 + Math.sin(((metrics as any).needleAngle * Math.PI) / 180) * 32}
                stroke="#22c55e"
                strokeWidth="3"
                filter="url(#glowLight)"
              />
            </g>

            {/* Connecting Precision Drive Belt */}
            <line x1="310" y1="194" x2="490" y2="194" stroke="#ff453a" strokeWidth="2.5" strokeDasharray="6 3" />
            <line x1="310" y1="286" x2="490" y2="286" stroke="#ff453a" strokeWidth="2.5" strokeDasharray="6 3" />

            {/* Dial Gauge */}
            <g transform="translate(340, 75)">
              <rect x="0" y="0" width="120" height="46" rx="8" fill="#151412" stroke="#22c55e" strokeWidth="1.5" />
              <text x="12" y="17" fill="#999" fontSize="7" fontFamily="monospace">DECODE ACCELERATION</text>
              <text x="12" y="37" fill="#22c55e" fontSize="16" fontFamily="monospace" fontWeight="bold">
                {(metrics as any).effectiveSpeedup}x SPEED
              </text>
            </g>
          </g>
        )}
      </svg>
    </div>
  );
}

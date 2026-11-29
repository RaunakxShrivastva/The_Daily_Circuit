import { useState } from 'react';
import {
  FileText,
  Sliders,
  ExternalLink,
  Cpu,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { RESEARCH_PAPERS, type ResearchPaperDeconstruction } from '../../data/researchPapers';
import { IsometricPaperMachine } from './IsometricPaperMachine';

export function ResearchStage() {
  const [selectedPaperId, setSelectedPaperId] = useState<string>(RESEARCH_PAPERS[0].id);
  const [activeLayer, setActiveLayer] = useState<number>(0);
  const [paramValues, setParamValues] = useState<Record<string, Record<string, number>>>(() => {
    const initial: Record<string, Record<string, number>> = {};
    RESEARCH_PAPERS.forEach((p) => {
      initial[p.id] = {};
      p.interactiveControls.forEach((c) => {
        initial[p.id][c.id] = c.defaultVal;
      });
    });
    return initial;
  });

  const activePaper: ResearchPaperDeconstruction =
    RESEARCH_PAPERS.find((p) => p.id === selectedPaperId) ?? RESEARCH_PAPERS[0];

  const handleControlChange = (controlId: string, val: number) => {
    setParamValues((prev) => ({
      ...prev,
      [activePaper.id]: {
        ...prev[activePaper.id],
        [controlId]: val,
      },
    }));
  };

  return (
    <section
      className="relative w-full min-h-screen pt-[78px] pb-16 px-4 sm:px-6 lg:px-12 flex flex-col items-center justify-start select-none"
      aria-label="Research Paper Interactive Deconstruction Desk"
    >
      {/* Top Header & Manifesto */}
      <div className="w-full max-w-[1180px] mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.2em] text-[#D63B24] mb-1.5">
            <Cpu size={12} />
            <span>ARXIV RESEARCH DECONSTRUCTION · ANATOMY ENGINE</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#F5F3EE] tracking-tight">
            Explorable Research Papers in Physical 3D Machines
          </h1>
          <p className="font-mono text-xs text-[#F5F3EE]/60 max-w-[620px] mt-1.5 leading-relaxed">
            No walls of text. We deconstruct frontier AI papers into interactive isometric test-rigs. Drag mechanical parameters to inspect how algorithms actually function.
          </p>
        </div>

        {/* Paper Switcher Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0" style={{ scrollbarWidth: 'none' }}>
          {RESEARCH_PAPERS.map((p) => {
            const isSelected = p.id === selectedPaperId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSelectedPaperId(p.id);
                  setActiveLayer(0);
                }}
                className={`px-3 py-1.5 rounded-full font-mono text-[10.5px] uppercase tracking-wider transition cursor-pointer shrink-0 border ${
                  isSelected
                    ? 'bg-[#D63B24] border-[#D63B24] text-white shadow-[0_0_16px_rgba(214,59,36,0.35)]'
                    : 'bg-black/55 border-white/12 text-[#F5F3EE]/75 hover:border-white/30'
                }`}
              >
                {p.title.split(':')[0]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Workbench */}
      <div className="w-full max-w-[1180px] grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Isometric Test-Rig & Live Tuner (Cols: 7) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {/* 3D Isometric Machine Viewer */}
          <IsometricPaperMachine
            paperId={activePaper.id}
            paramValues={paramValues[activePaper.id] ?? {}}
            activeLayer={activeLayer}
            onSelectLayer={setActiveLayer}
          />

          {/* Real-Time Mechanical Control Sliders */}
          <div className="rounded-2xl p-4 bg-black/60 border border-white/12 backdrop-blur-md">
            <div className="flex items-center justify-between mb-3 font-mono text-[10px] text-amber-300 uppercase tracking-widest">
              <div className="flex items-center gap-1.5">
                <Sliders size={12} />
                <span>INTERACTIVE RIG CONTROLS (TUNE TO SIMULATE)</span>
              </div>
              <span className="text-white/50">{activePaper.physicalMachineSubtitle}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {activePaper.interactiveControls.map((c) => {
                const currentVal = paramValues[activePaper.id]?.[c.id] ?? c.defaultVal;
                return (
                  <div key={c.id} className="space-y-1">
                    <div className="flex justify-between font-mono text-[10.5px] text-[#F5F3EE]">
                      <span className="text-[#F5F3EE]/80">{c.label}</span>
                      <strong className="text-amber-300 tabular-nums">
                        {currentVal} {c.unit}
                      </strong>
                    </div>
                    <input
                      type="range"
                      min={c.min}
                      max={c.max}
                      step={c.step}
                      value={currentVal}
                      onChange={(e) => handleControlChange(c.id, Number(e.target.value))}
                      className="w-full accent-[#D63B24] cursor-pointer"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Paper Metadata, Deconstructed Layers, & Specs (Cols: 5) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Paper Info & Breakthrough Badge */}
          <div className="rounded-2xl p-5 bg-black/60 border border-white/12 backdrop-blur-md">
            <div className="flex items-center justify-between mb-2">
              <span className="px-2 py-0.5 rounded font-mono text-[9px] font-bold uppercase tracking-wider text-white bg-[#D63B24]">
                {activePaper.metricBadge}
              </span>
              <span className="font-mono text-[10px] text-[#F5F3EE]/50">{activePaper.arxivId}</span>
            </div>

            <h2 className="font-serif text-xl font-bold text-[#F5F3EE] leading-snug">
              {activePaper.title}
            </h2>
            <div className="font-mono text-[10px] text-[#F5F3EE]/60 mt-1">
              {activePaper.authors} · {activePaper.date}
            </div>

            {/* 30-Second Plain English Translation */}
            <div className="mt-3.5 p-3 rounded-xl bg-white/[0.04] border border-white/10">
              <div className="font-mono text-[8px] uppercase tracking-widest text-amber-300 font-bold mb-1">
                45-SECOND INTUITION (PLAIN ENGLISH)
              </div>
              <p className="font-sans text-xs text-[#F5F3EE]/85 leading-relaxed">
                {activePaper.abstractTLDR}
              </p>
            </div>

            {/* Hardware Specification Micro-Matrix */}
            <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-white/10 font-mono text-[10px]">
              {activePaper.specRows.map((spec) => (
                <div key={spec.label} className="p-2 rounded-lg bg-black/40 border border-white/8">
                  <div className="text-[#F5F3EE]/50 text-[8.5px] uppercase">{spec.label}</div>
                  <div className="font-bold text-[#F5F3EE] mt-0.5">{spec.value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Deconstructed Layers (Exploded Anatomy Breakdown) */}
          <div className="rounded-2xl p-5 bg-black/60 border border-white/12 backdrop-blur-md">
            <div className="flex items-center gap-1.5 font-mono text-[10px] text-[#30D158] uppercase tracking-widest mb-3">
              <Layers size={12} />
              <span>DECONSTRUCTED MECHANISM LAYERS (CLICK TO ISOLATE)</span>
            </div>

            <div className="space-y-2">
              {activePaper.breakdownLayers.map((layer, idx) => {
                const isSelected = activeLayer === idx;
                return (
                  <div
                    key={layer.title}
                    onClick={() => setActiveLayer(idx)}
                    className={`p-3 rounded-xl transition cursor-pointer border ${
                      isSelected
                        ? 'bg-white/10 border-[#30D158] shadow-[0_0_12px_rgba(48,209,88,0.2)]'
                        : 'bg-white/[0.03] border-white/8 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-[11px] font-bold text-[#F5F3EE]">
                      <span>{layer.title}</span>
                      <span className="text-[9px] text-amber-300">{layer.deltaNote}</span>
                    </div>
                    <div className="font-mono text-[9px] text-[#30D158] mt-0.5">
                      Role: {layer.mechanismRole}
                    </div>
                    <p className="font-sans text-xs text-[#F5F3EE]/70 mt-1 leading-normal">
                      {layer.description}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* ArXiv Citation & Code Link */}
            <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
              <a
                href={`https://arxiv.org/abs/${activePaper.arxivId.replace('arXiv:', '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono text-[10px] text-amber-300 hover:text-amber-200 transition"
              >
                <FileText size={12} />
                <span>Read Original PDF on arXiv</span>
                <ExternalLink size={10} />
              </a>

              <div className="inline-flex items-center gap-1 font-mono text-[9.5px] text-[#F5F3EE]/50">
                <span>Part {activeLayer + 1} of {activePaper.breakdownLayers.length}</span>
                <ArrowRight size={10} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

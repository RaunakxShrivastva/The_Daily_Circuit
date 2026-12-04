import { useEffect, useState } from 'react';
import type { ResearchPaperDeconstruction } from '../../data/researchPapers';
import { fetchPaperAnatomy, type PaperAnatomyData } from '../../lib/paperAnatomy';

export function PaperAnatomyView({ paper }: { paper: ResearchPaperDeconstruction }) {
  const [anatomy, setAnatomy] = useState<PaperAnatomyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setActiveStep(0);

    fetchPaperAnatomy(paper)
      .then((data) => {
        if (cancelled) return;
        setAnatomy(data);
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
          <span>Analyzing {paper.arxivId} &amp; building visual anatomy…</span>
        </div>
        <p className="font-serif text-[14px] text-[#6B6254] mt-2">
          Extracting architecture flow, reported benchmarks, and key mechanisms from the source paper.
        </p>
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

  const currentFlow = anatomy.architectureFlow[activeStep] || anatomy.architectureFlow[0];

  return (
    <div className="space-y-6">
      {/* 1. 60-Second Executive Strip (Problem -> Mechanism -> Impact) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-lg border border-[#CEC5B3] bg-[#F7F3EA] p-5">
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7A6F5D] mb-2">
            01 · The Bottleneck
          </div>
          <p className="font-serif text-[14px] leading-relaxed text-[#141210]">
            {anatomy.overview.problem}
          </p>
        </div>
        <div className="rounded-lg border border-[#CEC5B3] bg-[#F7F3EA] p-5">
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E42B1A] mb-2">
            02 · Core Mechanism
          </div>
          <p className="font-serif text-[14px] leading-relaxed text-[#141210]">
            {anatomy.overview.mechanism}
          </p>
        </div>
        <div className="rounded-lg border border-[#CEC5B3] bg-[#F7F3EA] p-5">
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#15803D] mb-2">
            03 · Measured Impact
          </div>
          <p className="font-serif text-[14px] leading-relaxed text-[#141210]">
            {anatomy.overview.impact}
          </p>
        </div>
      </div>

      {/* 2. Key Reported Numbers */}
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

      {/* 3. Interactive Architecture Flowchart */}
      {anatomy.architectureFlow.length > 0 && (
        <div className="rounded-lg border border-[#CEC5B3] bg-[#F7F3EA] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-5 border-b border-[#D4CCB9]">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#5C5447]">
                System Anatomy &amp; Pipeline Diagram
              </div>
              <h3 className="font-serif text-lg font-bold text-[#141210]">
                Interactive Execution Flow
              </h3>
            </div>
            <span className="font-mono text-[10px] text-[#6B6254]">
              Click any stage to inspect
            </span>
          </div>

          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5 overflow-x-auto pb-2">
            {anatomy.architectureFlow.map((node, idx) => {
              const isSelected = idx === activeStep;
              return (
                <div key={idx} className="flex flex-col md:flex-row items-center gap-2.5 flex-1 min-w-[155px]">
                  <button
                    type="button"
                    onClick={() => setActiveStep(idx)}
                    className={`w-full text-left rounded-md border p-3.5 transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#141210] text-[#F6F1E6] border-[#141210] shadow-md'
                        : 'bg-white text-[#141210] border-[#CEC5B3] hover:border-[#141210]'
                    }`}
                  >
                    <div
                      className={`font-mono text-[9.5px] uppercase tracking-[0.14em] mb-1 ${
                        isSelected ? 'text-[#F59E0B]' : 'text-[#7A6F5D]'
                      }`}
                    >
                      STEP {node.step || String(idx + 1).padStart(2, '0')}
                    </div>
                    <div className="font-serif text-[14px] font-bold leading-snug">
                      {node.title}
                    </div>
                    <div
                      className={`font-mono text-[9.5px] mt-1 ${
                        isSelected ? 'text-[#D6CFC2]' : 'text-[#6B6254]'
                      }`}
                    >
                      {node.role}
                    </div>
                  </button>

                  {idx < anatomy.architectureFlow.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="font-mono text-[14px] text-[#8A7F6D] shrink-0 rotate-90 md:rotate-0"
                    >
                      →
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {currentFlow && (
            <div className="mt-4 rounded-md border border-[#D4CCB9] bg-white p-4">
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#E42B1A] mb-1">
                Stage {currentFlow.step || String(activeStep + 1).padStart(2, '0')} · {currentFlow.title}
              </div>
              <p className="font-serif text-[14px] leading-relaxed text-[#2C2822]">
                {currentFlow.detail}
              </p>
            </div>
          )}
        </div>
      )}

      {/* 4. Real Benchmark Comparison Charts (only rendered when paper reports numerical comparisons) */}
      {anatomy.benchmarks.length > 0 && (
        <div className="rounded-lg border border-[#CEC5B3] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-5 border-b border-[#E5DFD3]">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#5C5447]">
                Empirical Evaluation
              </div>
              <h3 className="font-serif text-lg font-bold text-[#141210]">
                Reported Benchmark Comparisons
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {anatomy.benchmarks.map((b, idx) => {
              const maxVal = Math.max(b.baselineValue, b.paperValue, 0.0001);
              const basePct = Math.max(4, Math.round((b.baselineValue / maxVal) * 100));
              const paperPct = Math.max(4, Math.round((b.paperValue / maxVal) * 100));
              return (
                <div
                  key={idx}
                  className="rounded-md border border-[#E5DFD3] bg-[#FAF8F4] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-[14.5px] font-bold text-[#141210]">
                      {b.metric}
                    </span>
                    <span className="font-mono text-[9.5px] uppercase tracking-wider text-[#6B6254]">
                      {b.higherIsBetter ? 'Higher is better' : 'Lower is better'}
                    </span>
                  </div>

                  {/* Baseline bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between font-mono text-[10.5px] text-[#5C5447]">
                      <span>{b.baselineLabel}</span>
                      <span>
                        {b.baselineValue} {b.unit}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-xs bg-[#E7E1D4] overflow-hidden">
                      <div
                        className="h-full bg-[#A89F91] transition-all duration-500"
                        style={{ width: `${basePct}%` }}
                      />
                    </div>
                  </div>

                  {/* Proposed Paper bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between font-mono text-[10.5px] font-semibold text-[#141210]">
                      <span>{b.paperLabel}</span>
                      <span className="text-[#E42B1A]">
                        {b.paperValue} {b.unit}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-xs bg-[#E7E1D4] overflow-hidden">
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

      {/* 5. Key Concepts & Takeaways */}
      {anatomy.concepts.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {anatomy.concepts.map((c, idx) => (
            <div key={idx} className="rounded-lg border border-[#CEC5B3] bg-[#F7F3EA] p-4">
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#5C5447] mb-1.5">
                {c.term}
              </div>
              <p className="font-serif text-[13px] leading-relaxed text-[#2C2822]">
                {c.explanation}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

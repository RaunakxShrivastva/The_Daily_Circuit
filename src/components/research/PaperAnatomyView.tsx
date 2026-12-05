import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { ResearchPaperDeconstruction } from '../../data/researchPapers';
import {
  clearCachedPaperVisual,
  fetchBespokePaperVisualHtml,
} from '../../lib/paperAnatomy';

export function PaperAnatomyView({ paper }: { paper: ResearchPaperDeconstruction }) {
  const [html, setHtml] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadVisual = useCallback(
    async (forceRegenerate = false) => {
      setLoading(true);
      if (forceRegenerate) {
        clearCachedPaperVisual(paper.arxivId);
      }
      const generated = await fetchBespokePaperVisualHtml(paper);
      setHtml(generated);
      setLoading(false);
    },
    [paper]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchBespokePaperVisualHtml(paper).then((generated) => {
      if (cancelled) return;
      setHtml(generated);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [paper]);

  if (loading || !html) {
    return (
      <div className="rounded-lg border border-[#CEC5B3] bg-[#F7F3EA] p-10 sm:p-14 text-center">
        <div className="inline-flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#5C5447]">
          <span className="w-2 h-2 rounded-full bg-[#E42B1A] animate-pulse" />
          <span>Synthesizing bespoke interactive explainer for {paper.arxivId}…</span>
        </div>
        <p className="font-serif text-[14px] text-[#6B6254] mt-2">
          Building custom interactive canvas simulation, charts, and visual anatomy from the paper.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#5C5447]">
          Interactive Visual Explainer · {paper.arxivId}
        </span>
        <button
          type="button"
          onClick={() => loadVisual(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white hover:bg-[#E7E1D4] border border-[#CEC5B3] font-mono text-[10px] uppercase tracking-wider text-[#141210] transition cursor-pointer"
        >
          <RefreshCw size={11} />
          <span>Regenerate Visual</span>
        </button>
      </div>

      <div className="rounded-lg overflow-hidden border border-[#CEC5B3] bg-[#F6F1E6] shadow-sm">
        <iframe
          key={`${paper.arxivId}-${html.length}`}
          srcDoc={html}
          sandbox="allow-scripts"
          title={`Interactive visual anatomy: ${paper.title}`}
          data-lenis-prevent
          className="w-full h-[84vh] min-h-[700px] border-0 bg-[#F6F1E6]"
        />
      </div>
    </div>
  );
}

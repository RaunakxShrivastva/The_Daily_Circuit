import { getGroqApiKey } from './groq';
import type { ResearchPaperDeconstruction } from '../data/researchPapers';

export interface AnatomyMetric {
  label: string;
  value: string;
  context: string;
}

export interface AnatomyFlowStep {
  step: string;
  title: string;
  role: string;
  kind?: 'input' | 'compute' | 'memory' | 'router' | 'output';
  detail: string;
}

export interface AnatomyBenchmark {
  metric: string;
  baselineLabel: string;
  baselineValue: number;
  paperLabel: string;
  paperValue: number;
  unit: string;
  higherIsBetter: boolean;
}

export interface AnatomyRadarAxis {
  axis: string;
  score: number;
  note: string;
}

export interface AnatomyInteractiveControl {
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultVal: number;
  formulaNote: string;
  outputLabel: string;
  outputUnit: string;
  scaleFactor: number;
  inverse?: boolean;
}

export interface AnatomyConcept {
  term: string;
  explanation: string;
}

export interface PaperAnatomyData {
  arxivId: string;
  overview: {
    problem: string;
    mechanism: string;
    impact: string;
  };
  keyMetrics: AnatomyMetric[];
  architectureFlow: AnatomyFlowStep[];
  benchmarks: AnatomyBenchmark[];
  radarProfile: AnatomyRadarAxis[];
  interactiveControl?: AnatomyInteractiveControl;
  concepts: AnatomyConcept[];
}

const memoryCache = new Map<string, PaperAnatomyData>();
const STORAGE_PREFIX = 'dc_paper_anatomy_v2_';

function readCachedAnatomy(arxivId: string): PaperAnatomyData | null {
  const mem = memoryCache.get(arxivId);
  if (mem) return mem;
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + arxivId);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PaperAnatomyData;
    if (parsed && parsed.overview && Array.isArray(parsed.architectureFlow)) {
      memoryCache.set(arxivId, parsed);
      return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function writeCachedAnatomy(arxivId: string, data: PaperAnatomyData) {
  memoryCache.set(arxivId, data);
  try {
    localStorage.setItem(STORAGE_PREFIX + arxivId, JSON.stringify(data));
  } catch {
    // Ignore quota errors
  }
}

export async function fetchPaperAnatomy(
  paper: ResearchPaperDeconstruction
): Promise<PaperAnatomyData> {
  const cleanId = paper.arxivId.replace(/^arXiv:/i, '').trim();
  const cached = readCachedAnatomy(cleanId);
  if (cached) return cached;

  // 1. Fetch real paper abstract + architecture + evaluation sections
  let paperContext = `Title: ${paper.title}\nAuthors: ${paper.authors} (${paper.date})\nAbstract: ${paper.abstractTLDR}`;
  try {
    const res = await fetch(`/api/paper?id=${encodeURIComponent(cleanId)}`, {
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const full = await res.json();
      const abstractText = full?.abstract || paper.abstractTLDR;
      const sections: { heading: string; paragraphs: string[] }[] = Array.isArray(full?.sections)
        ? full.sections
        : [];
      // Pick intro/method sections + any evaluation/results/experiment sections so benchmarks are included
      const introSecs = sections.slice(0, 4);
      const evalSecs = sections
        .filter((s) => /eval|result|experiment|benchmark|performance|ablation|compar/i.test(s.heading))
        .slice(0, 3);
      const chosen = [...new Map([...introSecs, ...evalSecs].map((s) => [s.heading, s])).values()];
      const sectionSnippets = chosen
        .map((s) => `## ${s.heading}\n${s.paragraphs.slice(0, 2).join('\n')}`)
        .join('\n\n');
      paperContext = `Title: ${full?.title || paper.title}\nAbstract: ${abstractText}\n\n${sectionSnippets}`.slice(
        0,
        7500
      );
    }
  } catch {
    // Fall back to paper metadata + abstractTLDR
  }

  // 2. Extract grounded visual anatomy + chart data
  const systemPrompt = `You are a scientific visualization & paper anatomy engineer. Convert the provided real arXiv paper into structured JSON for an interactive visual infographic.
STRICT RULES:
1. Ground every metric, stage, and benchmark in the provided paper text.
2. For "benchmarks": extract 2 to 4 real quantitative comparisons reported in the paper (e.g., baseline vs proposed model, or model sizes/context windows/speedups/accuracy scores with exact numbers).
3. For "radarProfile": score 5 dimensions (0-100) reflecting the paper's relative engineering focus & strengths stated in the text (e.g., "Throughput", "Memory Efficiency", "Scale / Context", "Reasoning / Accuracy", "Training Economy"), with a 1-sentence justification note each.
4. For "interactiveControl": define ONE real scaling parameter from the paper (e.g. Context Length, Active Experts, Precision Bits, or Batch/Compute) so the user can drag a slider and see the paper's scaling impact live.
Return ONLY raw JSON (no markdown fences) matching:
{
  "overview": {
    "problem": "1-2 crisp sentences on the bottleneck",
    "mechanism": "1-2 crisp sentences on the core mechanism",
    "impact": "1-2 crisp sentences on the measured impact"
  },
  "keyMetrics": [
    { "label": "Metric name", "value": "Exact stat", "context": "Short context" }
  ],
  "architectureFlow": [
    { "step": "01", "title": "Node title", "role": "2-4 word role", "kind": "input|compute|memory|router|output", "detail": "1-2 sentence explanation" }
  ],
  "benchmarks": [
    { "metric": "Benchmark/Scale name", "baselineLabel": "Baseline", "baselineValue": 100, "paperLabel": "Proposed", "paperValue": 180, "unit": "unit", "higherIsBetter": true }
  ],
  "radarProfile": [
    { "axis": "Dimension", "score": 85, "note": "Short paper-grounded note" }
  ],
  "interactiveControl": {
    "label": "Parameter name",
    "unit": "unit",
    "min": 1,
    "max": 128,
    "step": 1,
    "defaultVal": 32,
    "formulaNote": "How this parameter affects cost/latency/quality in this paper",
    "outputLabel": "Estimated Effect",
    "outputUnit": "x",
    "scaleFactor": 1.2,
    "inverse": false
  },
  "concepts": [
    { "term": "Concept name", "explanation": "1-2 sentence plain-English intuition" }
  ]
}`;

  const apiKey = getGroqApiKey();
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'openai/gpt-oss-120b',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: paperContext },
      ],
      temperature: 0.2,
      max_tokens: 2600,
    }),
  });

  if (!response.ok) {
    throw new Error(`Anatomy extraction failed (${response.status})`);
  }

  const json = await response.json();
  const rawContent: string = json?.choices?.[0]?.message?.content || '';
  if (!rawContent) {
    throw new Error('Empty anatomy response');
  }

  const stripped = rawContent
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const firstBrace = stripped.indexOf('{');
  const lastBrace = stripped.lastIndexOf('}');
  const jsonSlice =
    firstBrace !== -1 && lastBrace > firstBrace
      ? stripped.slice(firstBrace, lastBrace + 1)
      : stripped;

  const parsed = JSON.parse(jsonSlice);
  const result: PaperAnatomyData = {
    arxivId: cleanId,
    overview: {
      problem: parsed?.overview?.problem || paper.coreIdea,
      mechanism: parsed?.overview?.mechanism || paper.abstractTLDR,
      impact: parsed?.overview?.impact || paper.metricBadge,
    },
    keyMetrics: Array.isArray(parsed?.keyMetrics) ? parsed.keyMetrics.slice(0, 4) : [],
    architectureFlow: Array.isArray(parsed?.architectureFlow)
      ? parsed.architectureFlow.slice(0, 6)
      : [],
    benchmarks: Array.isArray(parsed?.benchmarks)
      ? parsed.benchmarks
          .filter(
            (b: any) =>
              typeof b?.baselineValue === 'number' &&
              typeof b?.paperValue === 'number' &&
              Number.isFinite(b.baselineValue) &&
              Number.isFinite(b.paperValue)
          )
          .slice(0, 4)
      : [],
    radarProfile: Array.isArray(parsed?.radarProfile)
      ? parsed.radarProfile
          .filter((r: any) => typeof r?.axis === 'string' && typeof r?.score === 'number')
          .slice(0, 6)
      : [],
    interactiveControl:
      parsed?.interactiveControl && typeof parsed.interactiveControl.min === 'number'
        ? parsed.interactiveControl
        : undefined,
    concepts: Array.isArray(parsed?.concepts) ? parsed.concepts.slice(0, 4) : [],
  };

  writeCachedAnatomy(cleanId, result);
  return result;
}

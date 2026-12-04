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
  concepts: AnatomyConcept[];
}

const memoryCache = new Map<string, PaperAnatomyData>();
const STORAGE_PREFIX = 'dc_paper_anatomy_v1_';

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

  // 1. Fetch real paper abstract + sections from /api/paper (4.5s cap so UI stays snappy)
  let paperContext = `Title: ${paper.title}\nAuthors: ${paper.authors} (${paper.date})\nAbstract: ${paper.abstractTLDR}`;
  try {
    const res = await fetch(`/api/paper?id=${encodeURIComponent(cleanId)}`, {
      signal: AbortSignal.timeout(4500),
    });
    if (res.ok) {
      const full = await res.json();
      const abstractText = full?.abstract || paper.abstractTLDR;
      const sectionSnippets = Array.isArray(full?.sections)
        ? full.sections
            .slice(0, 6)
            .map(
              (s: { heading: string; paragraphs: string[] }) =>
                `## ${s.heading}\n${s.paragraphs.slice(0, 2).join('\n')}`
            )
            .join('\n\n')
        : '';
      paperContext = `Title: ${full?.title || paper.title}\nAbstract: ${abstractText}\n\n${sectionSnippets}`.slice(
        0,
        5500
      );
    }
  } catch {
    // Fall back to paper metadata + abstractTLDR
  }

  // 2. Extract strict grounded JSON anatomy
  const systemPrompt = `You are a scientific research paper analyst. Convert the provided real arXiv paper text into a structured visual anatomy JSON object.
STRICT RULES:
1. Extract ONLY facts, architecture steps, metrics, and benchmark numbers explicitly stated in the paper text. NEVER invent or fabricate numbers.
2. If the paper text does not contain clear numerical baseline-vs-paper comparisons, return "benchmarks": [].
3. Keep all text crisp, technical, and concise.
Return ONLY valid JSON matching this exact schema:
{
  "overview": {
    "problem": "1-2 sentences on the bottleneck/problem addressed",
    "mechanism": "1-2 sentences on the core technical solution",
    "impact": "1-2 sentences on the key result"
  },
  "keyMetrics": [
    { "label": "Short metric name", "value": "Exact number/stat", "context": "Short 3-6 word context" }
  ],
  "architectureFlow": [
    { "step": "01", "title": "Short node title", "role": "2-4 word stage role", "detail": "1-2 sentence explanation of what happens here" }
  ],
  "benchmarks": [
    { "metric": "Benchmark name", "baselineLabel": "Baseline name", "baselineValue": 100, "paperLabel": "This paper", "paperValue": 180, "unit": "unit", "higherIsBetter": true }
  ],
  "concepts": [
    { "term": "Concept or formula name", "explanation": "1-2 sentence plain-English intuition" }
  ]
}
Include 3-4 keyMetrics, 4-5 architectureFlow steps, 0-4 benchmarks, and 2-3 concepts.`;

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
      max_tokens: 2200,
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
    concepts: Array.isArray(parsed?.concepts) ? parsed.concepts.slice(0, 4) : [],
  };

  writeCachedAnatomy(cleanId, result);
  return result;
}

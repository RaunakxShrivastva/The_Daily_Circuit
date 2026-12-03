import { askGroq } from "./groq";

export interface DailyEditionJson {
  date?: string;
  issueNumber?: number;
  editionTitle?: string;
  signalRatio?: number;
  pages?: {
    page1_front?: {
      headline?: string;
      subheadline?: string;
      leadBody?: string[];
      sixtySecondBrief?: string[];
    };
    page2_models?: {
      releases?: Array<{ name: string; lab: string; verifiedDelta: string }>;
    };
    page3_accuracy?: {
      battles?: Array<{
        benchmark: string;
        modelA?: { name: string; score: number };
        modelB?: { name: string; score: number };
        delta?: string;
      }>;
    };
    page4_repos?: {
      topRepos?: Array<{ repo: string; stars24h?: string; whyItMatters?: string }>;
    };
    page6_research?: {
      papers?: Array<{ title: string; arxivId?: string; breakthrough?: string }>;
    };
  };
}

let cachedEdition: DailyEditionJson | null = null;
let cachedAt = 0;

export async function getLiveEdition(): Promise<DailyEditionJson | null> {
  const now = Date.now();
  if (cachedEdition && now - cachedAt < 120_000) {
    return cachedEdition;
  }
  try {
    const res = await fetch(`/editions/latest.json?t=${Math.floor(now / 60000)}`);
    if (!res.ok) return cachedEdition;
    cachedEdition = (await res.json()) as DailyEditionJson;
    cachedAt = now;
    return cachedEdition;
  } catch {
    return cachedEdition;
  }
}

export function buildEditionDigestText(ed: DailyEditionJson | null): string {
  if (!ed?.pages) return "The Daily Circuit — Today's AI & Systems edition.";
  const p1 = ed.pages.page1_front;
  const models = ed.pages.page2_models?.releases?.slice(0, 3) || [];
  const battles = ed.pages.page3_accuracy?.battles?.slice(0, 2) || [];
  const repos = ed.pages.page4_repos?.topRepos?.slice(0, 3) || [];
  const papers = ed.pages.page6_research?.papers?.slice(0, 2) || [];

  return [
    `Date: ${ed.date || "Today"} | Issue #${ed.issueNumber || 43}`,
    `Lead Headline: ${p1?.headline || ""}`,
    `Subheadline: ${p1?.subheadline || ""}`,
    `Lead Story: ${(p1?.leadBody || []).join(" ").slice(0, 500)}`,
    `Brief Bullets: ${(p1?.sixtySecondBrief || []).join(" | ")}`,
    models.length
      ? `Models: ${models.map((m) => `${m.name} (${m.lab}: ${m.verifiedDelta})`).join("; ")}`
      : "",
    battles.length
      ? `Benchmarks: ${battles.map((b) => `${b.benchmark}: ${b.modelA?.name} ${b.modelA?.score}% vs ${b.modelB?.name} ${b.modelB?.score}%`).join("; ")}`
      : "",
    repos.length
      ? `Top Repos: ${repos.map((r) => `${r.repo} (${r.stars24h || ""}): ${r.whyItMatters || ""}`).join("; ")}`
      : "",
    papers.length
      ? `Research Papers: ${papers.map((p) => `${p.title} (${p.arxivId || ""}): ${p.breakthrough || ""}`).join("; ")}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * Generates a natural, conversational spoken briefing of today's live newspaper
 * using Groq LLM (never preloaded/static).
 */
export async function generateLiveSpokenBrief(): Promise<{
  script: string;
  issueNumber: number;
  date: string;
}> {
  const ed = await getLiveEdition();
  const digest = buildEditionDigestText(ed);
  const issueNumber = ed?.issueNumber || 43;
  const date = ed?.date || new Date().toISOString().slice(0, 10);

  try {
    const script = await askGroq(
      `Summarize today's Daily Circuit edition for a listener in a warm, natural, conversational podcast host tone (like ChatGPT Voice). Cover the lead story, top model/benchmark news, and top repo/paper in 4-5 crisp spoken sentences (under 95 words, no markdown, no bullet points, no asterisks).\n\nTODAY'S EDITION:\n${digest}`,
      "You are Inky, the charismatic AI voice anchor of The Daily Circuit. Speak naturally like a human host — zero markdown, zero bullet symbols, smooth transitions."
    );
    return { script, issueNumber, date };
  } catch {
    const p1 = ed?.pages?.page1_front;
    const fallback = `Good morning! This is Inky with The Daily Circuit Issue ${issueNumber}. Today's lead story: ${p1?.headline || "Frontier AI systems continue accelerating."}. ${p1?.subheadline || ""} ${(p1?.sixtySecondBrief || []).slice(0, 2).join(" ")}`;
    return { script: fallback.trim(), issueNumber, date };
  }
}

/**
 * Answers any user question grounded in today's live newspaper edition.
 */
export async function askInkyWithLiveEdition(userQuestion: string): Promise<{
  reply: string;
  edition: DailyEditionJson | null;
}> {
  const ed = await getLiveEdition();
  const digest = buildEditionDigestText(ed);

  const reply = await askGroq(
    `User asked: "${userQuestion}"\n\nAnswer concisely in 2-3 clear, conversational sentences using today's live Daily Circuit edition below whenever relevant (no markdown asterisks so it sounds great spoken aloud):\n\n${digest}`,
    "You are Inky, the witty, brilliant AI voice & editorial assistant of The Daily Circuit created by Raunak Shrivastva. Keep answers sharp, factual, conversational, and under 65 words."
  );

  return { reply, edition: ed };
}

import { getGroqApiKey } from './groq';
import type { ResearchPaperDeconstruction } from '../data/researchPapers';

const htmlMemoryCache = new Map<string, string>();
const HTML_STORAGE_PREFIX = 'dc_paper_visual_html_v1_';

export function clearCachedPaperVisual(arxivId: string) {
  const cleanId = arxivId.replace(/^arXiv:/i, '').trim();
  htmlMemoryCache.delete(cleanId);
  try {
    localStorage.removeItem(HTML_STORAGE_PREFIX + cleanId);
  } catch {
    // Ignore
  }
}

function readCachedHtml(arxivId: string): string | null {
  const mem = htmlMemoryCache.get(arxivId);
  if (mem) return mem;
  try {
    const raw = localStorage.getItem(HTML_STORAGE_PREFIX + arxivId);
    if (raw && raw.includes('</html>')) {
      htmlMemoryCache.set(arxivId, raw);
      return raw;
    }
  } catch {
    // Ignore
  }
  return null;
}

function writeCachedHtml(arxivId: string, html: string) {
  htmlMemoryCache.set(arxivId, html);
  try {
    localStorage.setItem(HTML_STORAGE_PREFIX + arxivId, html);
  } catch {
    // Ignore quota errors
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildFallbackVisualHtml(
  paper: ResearchPaperDeconstruction,
  abstractText: string,
  sectionHeadings: string[]
): string {
  const stages = (
    sectionHeadings.filter((h) => !/^(abstract|references|appendix)/i.test(h)).slice(0, 5).length >= 3
      ? sectionHeadings.filter((h) => !/^(abstract|references|appendix)/i.test(h)).slice(0, 5)
      : ['Input Encoding', `${paper.category} Mechanism`, 'Optimization & Scaling', 'Empirical Evaluation']
  ).map((s) => s.replace(/^\d+(\.\d+)*\s*/, '').slice(0, 32));

  const stagesJson = JSON.stringify(stages);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 24px; background: #F6F1E6; color: #141210; font-family: Georgia, serif; }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; margin-bottom: 18px; }
  .card { background: #FAF7F0; border: 1px solid #CEC5B3; border-radius: 8px; padding: 18px; }
  .kicker { font-size: 10px; text-transform: uppercase; letter-spacing: 0.14em; color: #6B6254; margin-bottom: 6px; }
  h2 { margin: 0 0 8px; font-size: 20px; }
  p { margin: 0; font-size: 14px; line-height: 1.55; color: #2C2822; }
  canvas { width: 100%; height: 220px; display: block; border-radius: 6px; background: #FFFFFF; border: 1px solid #D4CCB9; }
  .controls { display: flex; align-items: center; gap: 12px; margin-top: 12px; flex-wrap: wrap; }
  input[type=range] { flex: 1; accent-color: #E42B1A; }
  .pill { padding: 4px 10px; border-radius: 4px; background: #141210; color: #F6F1E6; font-size: 11px; }
</style>
</head>
<body>
  <div class="grid">
    <div class="card">
      <div class="kicker mono">${escapeHtml(paper.arxivId)} · ${escapeHtml(paper.category)}</div>
      <h2>${escapeHtml(paper.title)}</h2>
      <p>${escapeHtml(paper.coreIdea)}</p>
    </div>
    <div class="card">
      <div class="kicker mono">Abstract Summary</div>
      <p>${escapeHtml(abstractText.slice(0, 420))}${abstractText.length > 420 ? '…' : ''}</p>
    </div>
  </div>
  <div class="card">
    <div class="kicker mono">Interactive Architecture &amp; Signal Flow</div>
    <canvas id="flowCanvas" width="900" height="220"></canvas>
    <div class="controls">
      <span class="mono" style="font-size:11px;">Signal Speed:</span>
      <input id="speed" type="range" min="1" max="5" value="2" />
      <span id="stageLabel" class="pill mono">Stage 1</span>
    </div>
  </div>
  <script>
    const stages = ${stagesJson};
    const canvas = document.getElementById('flowCanvas');
    const ctx = canvas.getContext('2d');
    const speedEl = document.getElementById('speed');
    const labelEl = document.getElementById('stageLabel');
    let t = 0, active = 0;
    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (canvas.width / rect.width);
      const step = canvas.width / stages.length;
      active = Math.min(stages.length - 1, Math.max(0, Math.floor(x / step)));
      labelEl.textContent = stages[active];
    });
    labelEl.textContent = stages[0];
    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const w = canvas.width, h = canvas.height;
      ctx.strokeStyle = 'rgba(180,168,148,0.22)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      const pad = 40, boxW = 150, boxH = 72;
      const gap = (w - pad * 2 - stages.length * boxW) / Math.max(1, stages.length - 1);
      stages.forEach((s, i) => {
        const bx = pad + i * (boxW + gap), by = (h - boxH) / 2;
        if (i < stages.length - 1) {
          const nx = pad + (i + 1) * (boxW + gap);
          ctx.strokeStyle = '#9C9282'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(bx + boxW, h / 2); ctx.lineTo(nx, h / 2); ctx.stroke();
          const px = bx + boxW + ((t + i * 0.3) % 1) * (nx - (bx + boxW));
          ctx.fillStyle = '#E42B1A'; ctx.beginPath(); ctx.arc(px, h / 2, 4.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = i === active ? '#141210' : '#FAF7F0';
        ctx.strokeStyle = i === active ? '#E42B1A' : '#141210';
        ctx.lineWidth = i === active ? 2.5 : 1.4;
        ctx.beginPath(); ctx.roundRect(bx, by, boxW, boxH, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = i === active ? '#F6F1E6' : '#141210';
        ctx.font = 'bold 12px Georgia';
        ctx.fillText(s.slice(0, 18), bx + 12, by + 40);
        ctx.fillStyle = i === active ? '#F59E0B' : '#E42B1A';
        ctx.font = 'bold 10px monospace';
        ctx.fillText('STAGE 0' + (i + 1), bx + 12, by + 20);
      });
      t += 0.008 * Number(speedEl.value);
      requestAnimationFrame(draw);
    }
    draw();
  </script>
</body>
</html>`;
}

async function generateHtmlWithGroq(
  systemPrompt: string,
  paperContext: string,
  attempt = 0
): Promise<string> {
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
      temperature: 0.35,
      max_tokens: 3400,
    }),
  });

  if (response.status === 429 && attempt < 1) {
    await new Promise((r) => setTimeout(r, 1800));
    return generateHtmlWithGroq(systemPrompt, paperContext, attempt + 1);
  }

  if (!response.ok) {
    throw new Error(`Visual generator failed (${response.status})`);
  }

  const json = await response.json();
  const raw: string = json?.choices?.[0]?.message?.content || '';
  const cleaned = raw
    .replace(/^```(?:html)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const docStart = cleaned.search(/<!doctype html|<html/i);
  const html = docStart >= 0 ? cleaned.slice(docStart) : cleaned;
  if (!html.includes('</html>') || !html.includes('<body')) {
    throw new Error('Incomplete HTML visual');
  }
  return html;
}

export async function fetchBespokePaperVisualHtml(
  paper: ResearchPaperDeconstruction
): Promise<string> {
  const cleanId = paper.arxivId.replace(/^arXiv:/i, '').trim();
  const cached = readCachedHtml(cleanId);
  if (cached) return cached;

  let abstractText = paper.abstractTLDR;
  let sectionHeadings: string[] = [];
  let paperContext = `Title: ${paper.title}\nAuthors: ${paper.authors} (${paper.date})\nCategory: ${paper.category}\nAbstract: ${paper.abstractTLDR}`;

  try {
    const res = await fetch(`/api/paper?id=${encodeURIComponent(cleanId)}`, {
      signal: AbortSignal.timeout(4500),
    });
    if (res.ok) {
      const full = await res.json();
      if (full?.abstract) abstractText = full.abstract;
      const sections: { heading: string; paragraphs: string[] }[] = Array.isArray(full?.sections)
        ? full.sections
        : [];
      sectionHeadings = sections.map((s) => s.heading);
      const introSecs = sections.slice(0, 3);
      const evalSecs = sections
        .filter((s) => /eval|result|experiment|benchmark|performance|ablation|compar/i.test(s.heading))
        .slice(0, 2);
      const chosen = [...new Map([...introSecs, ...evalSecs].map((s) => [s.heading, s])).values()];
      const sectionSnippets = chosen
        .map((s) => `## ${s.heading}\n${s.paragraphs.slice(0, 1).join('\n')}`)
        .join('\n\n');
      paperContext = `Title: ${full?.title || paper.title}\nCategory: ${paper.category}\nAbstract: ${abstractText}\n\n${sectionSnippets}`.slice(
        0,
        2900
      );
    }
  } catch {
    // Fall back to metadata
  }

  const systemPrompt = `You are a VisualScholar interactive explainer generator. Build ONE self-contained HTML5 document (<!DOCTYPE html>...</html>) that visually & interactively explains THIS specific research paper so a reader understands it without reading the dense PDF.
DESIGN & TECH RULES:
1. Archival editorial palette: background #F6F1E6, cards #FAF7F0, borders #CEC5B3, ink #141210, accent #E42B1A, secondary #2563EB. Georgia serif headings + monospace labels.
2. Include AT LEAST TWO interactive visual elements tailored specifically to THIS paper's mechanism:
   - An interactive HTML5 <canvas> or animated SVG simulation/diagram of the paper's actual core mechanism (with clickable stages or live sliders/buttons that animate particles, attention weights, experts, memory blocks, or reasoning steps).
   - A Chart.js chart (<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js"></script>) plotting ONLY real reported numbers/scales from the paper text (or a live interactive scaling curve derived from the paper's stated parameters).
3. Include a crisp 3-card summary strip (Bottleneck, Core Mechanism, Key Result).
4. Keep JS bug-free, wrap Chart.js init safely in DOMContentLoaded, no external images, responsive CSS Grid.
Return ONLY the raw HTML document starting with <!DOCTYPE html> and ending with </html>.`;

  try {
    const html = await generateHtmlWithGroq(systemPrompt, paperContext);
    writeCachedHtml(cleanId, html);
    return html;
  } catch {
    return buildFallbackVisualHtml(paper, abstractText, sectionHeadings);
  }
}

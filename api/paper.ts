export interface PaperSection {
  heading: string;
  paragraphs: string[];
}

export interface FullPaperData {
  ok: boolean;
  arxivId: string;
  title?: string;
  authors?: string;
  published?: string;
  abstract?: string;
  sections: PaperSection[];
  absUrl: string;
  pdfUrl: string;
  htmlUrl?: string;
  error?: string;
}

function decodeEntities(str: string): string {
  return str
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/&times;/gi, '×')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

function cleanText(html: string): string {
  // Replace MathML <math ... alttext="...">...</math> with its readable alttext when present
  const withAltMath = html.replace(
    /<math\b[^>]*alttext=["']([^"']+)["'][^>]*>[\s\S]*?<\/math>/gi,
    (_, alt) => ` ${alt} `
  );
  return decodeEntities(withAltMath.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function parseArxivHtml(html: string, arxivId: string, htmlUrl: string): FullPaperData {
  const absUrl = `https://arxiv.org/abs/${arxivId}`;
  const pdfUrl = `https://arxiv.org/pdf/${arxivId}`;

  const titleMatch =
    html.match(/<h1[^>]*class=["'][^"']*ltx_title_document[^"']*["'][^>]*>([\s\S]*?)<\/h1>/i) ||
    html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch?.[1] ? cleanText(titleMatch[1]) : undefined;

  const authorMatches = [...html.matchAll(/<span[^>]*class=["'][^"']*ltx_personname[^"']*["'][^>]*>([\s\S]*?)<\/span>/gi)];
  const authorsList = authorMatches.map((m) => cleanText(m[1])).filter(Boolean);
  const authors =
    authorsList.length > 0
      ? authorsList.slice(0, 5).join(', ') + (authorsList.length > 5 ? ' et al.' : '')
      : undefined;

  const absMatch = html.match(/<div[^>]*class=["'][^"']*ltx_abstract[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
  let abstract: string | undefined;
  if (absMatch?.[1]) {
    const absWithoutHeading = absMatch[1].replace(/<h6[^>]*>[\s\S]*?<\/h6>/gi, '');
    abstract = cleanText(absWithoutHeading);
  }

  // Extract sections by matching h2/h3 titles and ltx_p paragraphs in document order
  const sections: PaperSection[] = [];
  let current: PaperSection | null = null;

  const bodyOnly = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi, ' ');

  // Stop before bibliography/references if present
  const bibIdx = bodyOnly.search(/<section[^>]*class=["'][^"']*ltx_bibliography[^"']*["']/i);
  const mainSlice = bibIdx > 0 ? bodyOnly.slice(0, bibIdx) : bodyOnly;

  const tokenRegex =
    /<h([23])\b[^>]*class=["'][^"']*ltx_title[^"']*["'][^>]*>([\s\S]*?)<\/h\1>|<p\b[^>]*class=["'][^"']*ltx_p[^"']*["'][^>]*>([\s\S]*?)<\/p>/gi;

  let match: RegExpExecArray | null;
  let totalParagraphs = 0;
  while ((match = tokenRegex.exec(mainSlice)) !== null) {
    if (match[2]) {
      const heading = cleanText(match[2]);
      if (!heading || /^references$/i.test(heading)) continue;
      if (current && current.paragraphs.length > 0) {
        sections.push(current);
      }
      current = { heading, paragraphs: [] };
    } else if (match[3]) {
      const pText = cleanText(match[3]);
      if (pText.length < 30) continue;
      if (!current) {
        current = { heading: 'Paper Text', paragraphs: [] };
      }
      current.paragraphs.push(pText);
      totalParagraphs++;
      if (totalParagraphs >= 120) break;
    }
  }
  if (current && current.paragraphs.length > 0) {
    sections.push(current);
  }

  return {
    ok: true,
    arxivId,
    title,
    authors,
    abstract,
    sections,
    absUrl,
    pdfUrl,
    htmlUrl,
  };
}

export async function fetchFullArxivPaper(rawId: string): Promise<FullPaperData> {
  const cleanId = rawId.replace(/^arXiv:/i, '').trim();
  const baseId = cleanId.replace(/v\d+$/i, '');
  const absUrl = `https://arxiv.org/abs/${baseId}`;
  const pdfUrl = `https://arxiv.org/pdf/${baseId}`;

  if (!/^\d{4}\.\d{4,5}(v\d+)?$/i.test(cleanId)) {
    return { ok: false, arxivId: cleanId, sections: [], absUrl, pdfUrl, error: 'Invalid arXiv ID' };
  }

  const candidates = [
    `https://arxiv.org/html/${cleanId}`,
    `https://arxiv.org/html/${baseId}v1`,
    `https://ar5iv.labs.arxiv.org/html/${baseId}`,
  ];

  for (const url of candidates) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; DailyCircuitReader/1.0)',
          Accept: 'text/html',
        },
        redirect: 'follow',
        signal: AbortSignal.timeout(7000),
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('text/html')) {
        const html = await res.text();
        const parsed = parseArxivHtml(html, baseId, res.url || url);
        if (parsed.sections.length > 0 || parsed.abstract) {
          return parsed;
        }
      }
    } catch {
      // Try next candidate
    }
  }

  // Fallback to official arXiv Atom API for abstract & metadata
  try {
    const apiRes = await fetch(`https://export.arxiv.org/api/query?id_list=${encodeURIComponent(baseId)}`, {
      signal: AbortSignal.timeout(6000),
    });
    if (apiRes.ok) {
      const xml = await apiRes.text();
      const entry = xml.split('<entry>')[1] || '';
      const title = entry.match(/<title>([\s\S]*?)<\/title>/)?.[1]?.replace(/\s+/g, ' ').trim();
      const published = entry.match(/<published>([^T]+)/)?.[1];
      const authors = [...entry.matchAll(/<author><name>([^<]+)<\/name><\/author>/g)]
        .map((m) => m[1])
        .slice(0, 5)
        .join(', ');
      const abstract = entry.match(/<summary>([\s\S]*?)<\/summary>/)?.[1]?.replace(/\s+/g, ' ').trim();
      return {
        ok: true,
        arxivId: baseId,
        title,
        authors,
        published,
        abstract,
        sections: [],
        absUrl,
        pdfUrl,
      };
    }
  } catch {
    // Ignore
  }

  return { ok: false, arxivId: baseId, sections: [], absUrl, pdfUrl, error: 'Unable to fetch paper' };
}

export default async function handler(req: any, res: any) {
  const id = typeof req.query?.id === 'string' ? req.query.id : '';
  if (!id) {
    res.status(400).json({ ok: false, arxivId: '', sections: [], absUrl: '', pdfUrl: '', error: 'Missing id' });
    return;
  }
  const data = await fetchFullArxivPaper(id);
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
  res.status(200).json(data);
}

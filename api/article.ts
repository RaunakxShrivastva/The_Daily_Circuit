export interface ExtractedArticle {
  ok: boolean;
  url: string;
  ogImage?: string;
  title?: string;
  byline?: string;
  paragraphs: string[];
  error?: string;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/&hellip;/gi, '…')
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMetaContent(html: string, keys: string[]): string | undefined {
  for (const key of keys) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re1 = new RegExp(
      `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["'][^>]*>`,
      'i'
    );
    const re2 = new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["'][^>]*>`,
      'i'
    );
    const match = html.match(re1) || html.match(re2);
    if (match?.[1]) {
      return decodeHtmlEntities(match[1].trim());
    }
  }
  return undefined;
}

function resolveUrl(raw: string | undefined, base: string): string | undefined {
  if (!raw) return undefined;
  try {
    const parsed = new URL(raw, base);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function extractParagraphsFromChunk(chunk: string): string[] {
  const results: string[] = [];
  const seen = new Set<string>();
  const pRegex = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
  let match: RegExpExecArray | null;
  while ((match = pRegex.exec(chunk)) !== null) {
    const text = stripTags(match[1]);
    if (text.length < 30) continue;
    // Skip common cookie/subscription boilerplate
    if (/^(subscribe|sign in|log in|accept cookies|we use cookies|all rights reserved)/i.test(text)) {
      continue;
    }
    if (!seen.has(text)) {
      seen.add(text);
      results.push(text);
    }
    if (results.length >= 60) break;
  }
  return results;
}

export function extractArticleFromHtml(html: string, finalUrl: string): ExtractedArticle {
  const rawOgImage = extractMetaContent(html, [
    'og:image',
    'og:image:secure_url',
    'twitter:image',
    'twitter:image:src',
  ]);
  const ogImage = resolveUrl(rawOgImage, finalUrl);

  const rawTitle =
    extractMetaContent(html, ['og:title', 'twitter:title']) ||
    html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const title = rawTitle ? stripTags(rawTitle) : undefined;

  const byline = extractMetaContent(html, ['author', 'article:author', 'twitter:creator']);

  const cleaned = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<(nav|footer|header|aside|form)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');

  const articleMatch = cleaned.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i);
  const mainMatch = cleaned.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);

  let paragraphs = articleMatch ? extractParagraphsFromChunk(articleMatch[1]) : [];
  if (paragraphs.length < 2 && mainMatch) {
    const mainParas = extractParagraphsFromChunk(mainMatch[1]);
    if (mainParas.length > paragraphs.length) paragraphs = mainParas;
  }
  if (paragraphs.length < 2) {
    const bodyParas = extractParagraphsFromChunk(cleaned);
    if (bodyParas.length > paragraphs.length) paragraphs = bodyParas;
  }

  return {
    ok: true,
    url: finalUrl,
    ogImage,
    title,
    byline,
    paragraphs,
  };
}

export async function fetchAndExtractArticle(targetUrl: string): Promise<ExtractedArticle> {
  let parsed: URL;
  try {
    parsed = new URL(targetUrl);
  } catch {
    return { ok: false, url: targetUrl, paragraphs: [], error: 'Invalid URL' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, url: targetUrl, paragraphs: [], error: 'Unsupported protocol' };
  }

  try {
    const response = await fetch(parsed.toString(), {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(6000),
    });

    const contentType = response.headers.get('content-type') || '';
    if (!response.ok || (!contentType.includes('text/html') && !contentType.includes('application/xhtml'))) {
      return {
        ok: false,
        url: response.url || parsed.toString(),
        paragraphs: [],
        error: `HTTP ${response.status}`,
      };
    }

    const html = await response.text();
    return extractArticleFromHtml(html, response.url || parsed.toString());
  } catch (err: any) {
    return {
      ok: false,
      url: parsed.toString(),
      paragraphs: [],
      error: err?.message || 'Fetch failed',
    };
  }
}

export default async function handler(req: any, res: any) {
  const rawUrl = typeof req.query?.url === 'string' ? req.query.url : '';
  if (!rawUrl) {
    res.status(400).json({ ok: false, url: '', paragraphs: [], error: 'Missing url parameter' });
    return;
  }

  const result = await fetchAndExtractArticle(rawUrl);
  res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=3600');
  res.status(200).json(result);
}

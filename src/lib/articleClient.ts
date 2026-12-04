export interface OriginalArticleData {
  ok: boolean;
  url: string;
  ogImage?: string;
  title?: string;
  byline?: string;
  paragraphs: string[];
  error?: string;
}

const articleCache = new Map<string, OriginalArticleData>();
const inflightCache = new Map<string, Promise<OriginalArticleData>>();

export function getCachedArticle(url?: string): OriginalArticleData | undefined {
  if (!url) return undefined;
  return articleCache.get(url);
}

export async function fetchOriginalArticle(url?: string): Promise<OriginalArticleData | null> {
  if (!url || !/^https?:\/\//i.test(url)) return null;

  const cached = articleCache.get(url);
  if (cached) return cached;

  const existingPromise = inflightCache.get(url);
  if (existingPromise) return existingPromise;

  const promise = (async (): Promise<OriginalArticleData> => {
    try {
      const res = await fetch(`/api/article?url=${encodeURIComponent(url)}`);
      if (!res.ok) {
        const failed: OriginalArticleData = {
          ok: false,
          url,
          paragraphs: [],
          error: `HTTP ${res.status}`,
        };
        articleCache.set(url, failed);
        return failed;
      }
      const data = (await res.json()) as OriginalArticleData;
      articleCache.set(url, data);
      return data;
    } catch (err: any) {
      const failed: OriginalArticleData = {
        ok: false,
        url,
        paragraphs: [],
        error: err?.message || 'Request failed',
      };
      articleCache.set(url, failed);
      return failed;
    } finally {
      inflightCache.delete(url);
    }
  })();

  inflightCache.set(url, promise);
  return promise;
}

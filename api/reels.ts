export interface TechReelItem {
  videoId: string;
  title: string;
  url: string;
  published: string;
  channel: string;
  channelId: string;
  topic: string;
}

const CURATED_CHANNELS = [
  { id: 'UCXZCJLdBC09xxGZ6gcdrc6A', name: 'OpenAI', topic: 'Frontier AI' },
  { id: 'UCP7jMXSY2xbc3KCAE0MHQ-A', name: 'Google DeepMind', topic: 'AI Research' },
  { id: 'UCHuiy8bXnmK5nisYHUd1J5g', name: 'NVIDIA', topic: 'GPUs & AI' },
  { id: 'UCddiUEpeqJcYeBxX1IVBKvQ', name: 'The Verge', topic: 'Tech News' },
  { id: 'UCoebwHSTvwalADTJhps0emA', name: 'Wes Bos', topic: 'Web Dev' },
  { id: 'UCeeFfhMcJa1kjtfZAGskOCA', name: 'TechLinked', topic: 'Tech Updates' },
  { id: 'UCawZsQWqfGSbCI5yjkdVkTA', name: 'Matthew Berman', topic: 'AI Models' },
  { id: 'UChpleBmo18P08aKCIgti38g', name: 'Matt Wolfe', topic: 'AI News' },
  { id: 'UC9x0AN7BWHpCDHSm9NiJFJQ', name: 'NetworkChuck', topic: 'Systems & Cloud' },
  { id: 'UC_x5XG1OV2P6uZZ5FSM9Ttw', name: 'Google for Developers', topic: 'AI & Web' },
  { id: 'UCVHFbqXqoYvEWM1Ddxl0QDg', name: 'Android Developers', topic: 'Mobile & Dev' },
];

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

export default async function handler(_req: any, res: any) {
  try {
    const results = await Promise.all(
      CURATED_CHANNELS.map(async (ch) => {
        try {
          const response = await fetch(
            `https://www.youtube.com/feeds/videos.xml?channel_id=${ch.id}`,
            { headers: { 'User-Agent': 'TheDailyCircuit/1.0' } }
          );
          if (!response.ok) return [];
          const xml = await response.text();
          const entries = [
            ...xml.matchAll(
              /<entry>[\s\S]*?<yt:videoId>(.*?)<\/yt:videoId>[\s\S]*?<title>(.*?)<\/title>[\s\S]*?<link rel="alternate" href="(.*?)"\/>[\s\S]*?<published>(.*?)<\/published>/g
            ),
          ];
          return entries
            .filter((m) => m[3].includes('/shorts/'))
            .slice(0, 6)
            .map((m): TechReelItem => ({
              videoId: m[1],
              title: decodeXmlEntities(m[2]),
              url: m[3],
              published: m[4],
              channel: ch.name,
              channelId: ch.id,
              topic: ch.topic,
            }));
        } catch {
          return [];
        }
      })
    );

    const reels = results
      .flat()
      .sort((a, b) => new Date(b.published).getTime() - new Date(a.published).getTime());

    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    res.status(200).json({ reels, updatedAt: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ reels: [], error: 'Failed to fetch YouTube RSS feeds' });
  }
}

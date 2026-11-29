export interface TechReelItem {
  videoId: string;
  title: string;
  url: string;
  published: string;
  channel: string;
  channelId: string;
  topic: string;
  isCustom?: boolean;
}

export const CURATED_TECH_CHANNELS = [
  {
    id: 'UCawZsQWqfGSbCI5yjkdVkTA',
    name: 'Matthew Berman',
    topic: 'AI Models',
    avatar: 'https://yt3.googleusercontent.com/1X83USLZjNCWy21jOEP9rhsLujx6airwI-ANVsBhWMoErFuUkbx6-tDBjM-OAaIwxDv8MoUlHUk=s176-c-k-c0x00ffffff-no-rj',
  },
  {
    id: 'UChpleBmo18P08aKCIgti38g',
    name: 'Matt Wolfe',
    topic: 'AI News',
    avatar: 'https://yt3.googleusercontent.com/Xfsv8L8S4Dt2PPpgaexoMluK9gkm4H77TY-Sae7DbY8qKSaGI0FOS_uzw65kxVtdQlYvc02bB6k=s176-c-k-c0x00ffffff-no-rj',
  },
  {
    id: 'UC9x0AN7BWHpCDHSm9NiJFJQ',
    name: 'NetworkChuck',
    topic: 'Systems & Cloud',
    avatar: 'https://yt3.googleusercontent.com/ytc/AIdro_k01-_GpvVZW8w4ULtaQaa55ls8aMf2a5dXhIe56pjMvG0=s176-c-k-c0x00ffffff-no-rj',
  },
  {
    id: 'UC_x5XG1OV2P6uZZ5FSM9Ttw',
    name: 'Google for Developers',
    topic: 'AI & Web',
    avatar: 'https://yt3.googleusercontent.com/r99eRlOesQkJe7pOzDY4JazAlhidoVp-0syxBnYjfeHdmUXGa5zOxcozaxKF2oPHg3RkglecZQ=s176-c-k-c0x00ffffff-no-rj',
  },
  {
    id: 'UCVHFbqXqoYvEWM1Ddxl0QDg',
    name: 'Android Developers',
    topic: 'Mobile & Dev',
    avatar: 'https://yt3.googleusercontent.com/EHeb-8tJrP7zx3CtbC_toKOJDlhQdyRKPv5CLAAP8Ep5AyxXUvQ_qpK7KgNzMr97eHj_MEuuv5w=s176-c-k-c0x00ffffff-no-rj',
  },
];

export const FALLBACK_TECH_REELS: TechReelItem[] = [
  {
    videoId: 'OvaETEQqxDA',
    title: 'Gemini Neon Is a Great Model',
    url: 'https://www.youtube.com/shorts/OvaETEQqxDA',
    published: '2026-11-28T22:25:59+00:00',
    channel: 'Matthew Berman',
    channelId: 'UCawZsQWqfGSbCI5yjkdVkTA',
    topic: 'AI Models',
  },
  {
    videoId: 'gUlFwEG_lD0',
    title: "They're Making Robot Bees Now?",
    url: 'https://www.youtube.com/shorts/gUlFwEG_lD0',
    published: '2026-11-28T06:28:30+00:00',
    channel: 'Matt Wolfe',
    channelId: 'UChpleBmo18P08aKCIgti38g',
    topic: 'AI News',
  },
  {
    videoId: 'oeDmO6Z-yns',
    title: 'My 5-Step AI Setup (Steal This)',
    url: 'https://www.youtube.com/shorts/oeDmO6Z-yns',
    published: '2026-11-27T12:00:05+00:00',
    channel: 'NetworkChuck',
    channelId: 'UC9x0AN7BWHpCDHSm9NiJFJQ',
    topic: 'Systems & Cloud',
  },
  {
    videoId: 'ZGX2NLLLYkY',
    title: 'How Tesla Generates Its Third-Person Reality View',
    url: 'https://www.youtube.com/shorts/ZGX2NLLLYkY',
    published: '2026-11-27T10:57:41+00:00',
    channel: 'Matthew Berman',
    channelId: 'UCawZsQWqfGSbCI5yjkdVkTA',
    topic: 'AI Models',
  },
  {
    videoId: '4omPdu3mAEE',
    title: 'Get Your Uber Eats Via Drone',
    url: 'https://www.youtube.com/shorts/4omPdu3mAEE',
    published: '2026-11-27T01:01:54+00:00',
    channel: 'Matt Wolfe',
    channelId: 'UChpleBmo18P08aKCIgti38g',
    topic: 'AI News',
  },
  {
    videoId: 'E4787_kbfZw',
    title: 'No Routers. No Cables. Still Networking.',
    url: 'https://www.youtube.com/shorts/E4787_kbfZw',
    published: '2026-11-26T01:32:49+00:00',
    channel: 'NetworkChuck',
    channelId: 'UC9x0AN7BWHpCDHSm9NiJFJQ',
    topic: 'Systems & Cloud',
  },
  {
    videoId: 'ZEV9ZTSXiyI',
    title: 'New automation APIs for Android developer verification',
    url: 'https://www.youtube.com/shorts/ZEV9ZTSXiyI',
    published: '2026-11-25T19:17:47+00:00',
    channel: 'Android Developers',
    channelId: 'UCVHFbqXqoYvEWM1Ddxl0QDg',
    topic: 'Mobile & Dev',
  },
  {
    videoId: 'BWpsNrkt6Z4',
    title: "I've never seen a drone do this...",
    url: 'https://www.youtube.com/shorts/BWpsNrkt6Z4',
    published: '2026-11-25T16:37:45+00:00',
    channel: 'Matt Wolfe',
    channelId: 'UChpleBmo18P08aKCIgti38g',
    topic: 'AI News',
  },
  {
    videoId: 'R2425qOL7Fg',
    title: 'Create visual depth with progressive blur in Jetpack Compose',
    url: 'https://www.youtube.com/shorts/R2425qOL7Fg',
    published: '2026-11-23T19:53:34+00:00',
    channel: 'Android Developers',
    channelId: 'UCVHFbqXqoYvEWM1Ddxl0QDg',
    topic: 'Mobile & Dev',
  },
  {
    videoId: 'oHLQj750M9U',
    title: 'I Built a Streaming Service Inside the Terminal',
    url: 'https://www.youtube.com/shorts/oHLQj750M9U',
    published: '2026-11-21T15:00:16+00:00',
    channel: 'NetworkChuck',
    channelId: 'UC9x0AN7BWHpCDHSm9NiJFJQ',
    topic: 'Systems & Cloud',
  },
  {
    videoId: 'gp66d6d46SI',
    title: '5 reasons you still need to learn Git in 2026',
    url: 'https://www.youtube.com/shorts/gp66d6d46SI',
    published: '2026-11-18T22:46:03+00:00',
    channel: 'NetworkChuck',
    channelId: 'UC9x0AN7BWHpCDHSm9NiJFJQ',
    topic: 'Systems & Cloud',
  },
  {
    videoId: 'cv8tEbKtEvk',
    title: 'Building an autonomous plant rover with Gemini Live',
    url: 'https://www.youtube.com/shorts/cv8tEbKtEvk',
    published: '2026-10-29T01:00:36+00:00',
    channel: 'Google for Developers',
    channelId: 'UC_x5XG1OV2P6uZZ5FSM9Ttw',
    topic: 'AI & Web',
  },
  {
    videoId: 'CsF5oqVV5YE',
    title: 'Voice design and voice replication with Gemini 3.8 Flash TTS',
    url: 'https://www.youtube.com/shorts/CsF5oqVV5YE',
    published: '2026-10-21T23:00:08+00:00',
    channel: 'Google for Developers',
    channelId: 'UC_x5XG1OV2P6uZZ5FSM9Ttw',
    topic: 'AI & Web',
  },
  {
    videoId: 'LJ2v4-FvPcA',
    title: 'Builders building with Gemini Audio',
    url: 'https://www.youtube.com/shorts/LJ2v4-FvPcA',
    published: '2026-10-16T21:00:00+00:00',
    channel: 'Google for Developers',
    channelId: 'UC_x5XG1OV2P6uZZ5FSM9Ttw',
    topic: 'AI & Web',
  },
];

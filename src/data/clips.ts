import {
  BirthYearMilestone,
  BirthdayPreference,
  ContentCategory,
  DateEventItem,
  DayAccessStatus,
  GlimpseClip,
  LensCategory,
} from '../types';

const _now = new Date();
export const TODAY_MONTH = _now.getMonth() + 1;
export const TODAY_DAY = _now.getDate();
export const TODAY_YEAR = _now.getFullYear();
export const TODAY_KEY = `${String(TODAY_MONTH).padStart(2, '0')}-${String(TODAY_DAY).padStart(2, '0')}`;
export const CATALOG_URL = 'https://videos.dateglimpse.com/catalog.json';

export const LENS_CATEGORIES: LensCategory[] = [
  'All',
  'History',
  'Geography',
  'Science',
  'Architecture',
  'Wonders',
];

export const MONTHS = [
  {num: 1, name: 'January', short: 'Jan', days: 31},
  {num: 2, name: 'February', short: 'Feb', days: 29}, // Leap-day inclusive (366 days)
  {num: 3, name: 'March', short: 'Mar', days: 31},
  {num: 4, name: 'April', short: 'Apr', days: 30},
  {num: 5, name: 'May', short: 'May', days: 31},
  {num: 6, name: 'June', short: 'Jun', days: 30},
  {num: 7, name: 'July', short: 'Jul', days: 31},
  {num: 8, name: 'August', short: 'Aug', days: 31},
  {num: 9, name: 'September', short: 'Sep', days: 30},
  {num: 10, name: 'October', short: 'Oct', days: 31},
  {num: 11, name: 'November', short: 'Nov', days: 30},
  {num: 12, name: 'December', short: 'Dec', days: 31},
];

export function formatDateKey(month: number, day: number): string {
  return `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function parseDateKey(key: string): {month: number; day: number} | null {
  const match = /^(\d{2})-(\d{2})$/.exec(key);
  if (!match) return null;
  const month = Number(match[1]);
  const day = Number(match[2]);
  const meta = MONTHS.find((m) => m.num === month);
  if (!meta || day < 1 || day > meta.days) return null;
  return {month, day};
}

export function formatReadableDate(month: number, day: number): string {
  const meta = MONTHS.find((m) => m.num === month);
  return meta ? `${meta.name} ${day}` : `${month}/${day}`;
}

export function getAdjacentDate(month: number, day: number, delta: -1 | 1): string {
  const allKeys: string[] = [];
  for (const m of MONTHS) {
    for (let d = 1; d <= m.days; d++) {
      allKeys.push(formatDateKey(m.num, d));
    }
  }
  const idx = allKeys.indexOf(formatDateKey(month, day));
  if (idx === -1) return TODAY_KEY;
  return allKeys[(idx + delta + allKeys.length) % allKeys.length];
}

export function isFutureDate(month: number, day: number): boolean {
  if (month > TODAY_MONTH) return true;
  if (month === TODAY_MONTH && day > TODAY_DAY) return true;
  return false;
}

export function daysUntilDate(month: number, day: number): number {
  const now = new Date(TODAY_YEAR, TODAY_MONTH - 1, TODAY_DAY);
  const target = new Date(TODAY_YEAR, month - 1, day);
  if (target < now) {
    target.setFullYear(TODAY_YEAR + 1);
  }
  return Math.max(1, Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
}

export function getDayAccessStatus(
  month: number,
  day: number,
  birthday: BirthdayPreference | null,
  unlockedShareKey: string | null,
  remoteClips?: Record<string, GlimpseClip>
): DayAccessStatus {
  const key = formatDateKey(month, day);
  if (birthday && birthday.month === month && birthday.day === day) {
    return 'birthday';
  }
  if (FEATURED_CLIPS[key] || remoteClips?.[key]) {
    return 'featured';
  }
  if (unlockedShareKey === key) {
    return 'open';
  }
  if (isFutureDate(month, day)) {
    return 'locked';
  }
  return 'open';
}

export function formatTimecode(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function getRandomOpenDateKey(): string {
  const candidates: string[] = [];
  for (const m of MONTHS) {
    for (let d = 1; d <= m.days; d++) {
      if (!isFutureDate(m.num, d)) {
        candidates.push(formatDateKey(m.num, d));
      }
    }
  }
  return candidates[Math.floor(Math.random() * candidates.length)] ?? TODAY_KEY;
}

/**
 * Two handcrafted prototype reels using bespoke 9:16 editorial photography.
 * To swap in rendered Flow + Flow Music MP4 files hosted on Backblaze B2 or R2,
 * simply add `videoUrl: "https://videos.dateglimpse.com/12-19.mp4"`.
 */
export const FEATURED_CLIPS: Record<string, GlimpseClip> = {
  '12-20': {
    dateKey: '12-20',
    month: 12,
    day: 20,
    year: 2026,
    category: 'History',
    title: 'Live Video Stream Test from Backblaze B2',
    hook: 'This slot is streaming your real uploaded MP4 directly from your free Backblaze B2 bucket through Cloudflare—zero ads, zero bandwidth fees. Replace hooks.mp4 with your finished Flow reel anytime.',
    location: 'dateglimpse-videos · us-east-005',
    coordinates: 'videos.dateglimpse.com/hooks.mp4',
    sourceLabel: 'Backblaze B2 + Cloudflare CDN',
    sourceUrl: 'https://videos.dateglimpse.com/hooks.mp4',
    youtubeUrl: 'https://youtube.com/@DateGlimpse',
    tiktokUrl: 'https://tiktok.com/@dateglimpse',
    totalDurationSec: 45,
    mood: 'hearth',
    videoUrl: 'https://videos.dateglimpse.com/hooks.mp4',
    scenes: [],
  },
  '12-19': {
    dateKey: '12-19',
    month: 12,
    day: 19,
    year: 1843,
    category: 'History',
    title: 'The Little Book That Sold Out by Christmas Eve',
    hook: 'On December 19, 1843, a struggling 31-year-old Charles Dickens self-funded a slim red novella in London. All 6,000 copies vanished in five days—and reshaped how the modern world imagines winter generosity.',
    location: 'London, United Kingdom',
    coordinates: '51.5072° N, 0.1276° W',
    sourceLabel: 'British Library & Wikipedia',
    sourceUrl: 'https://en.wikipedia.org/wiki/A_Christmas_Carol',
    youtubeUrl: 'https://youtube.com/@DateGlimpse',
    tiktokUrl: 'https://tiktok.com/@dateglimpse',
    totalDurationSec: 24,
    mood: 'hearth',
    videoUrl: 'https://videos.dateglimpse.com/12-19.mp4',
    scenes: [
      {
        id: 'dickens-1',
        imageUrl: '/src/assets/images/dickens_london_fog_1843_1797738844158.jpg',
        imageAlt: 'Foggy gaslit London street beside a glowing Victorian bookshop in December 1843',
        chapterLabel: '01 · London, 1843',
        caption: 'In the foggy December of 1843, London bookshops placed a thin red book in the window—and couldn’t keep it on the shelves.',
        durationSec: 13,
        motion: 'zoom-in',
      },
      {
        id: 'dickens-2',
        imageUrl: '/src/assets/images/dickens_first_edition_book_1797738845825.jpg',
        imageAlt: 'Antique 1843 clothbound hardcover book resting on a walnut desk next to a brass oil lamp',
        chapterLabel: '02 · The Six-Week Gamble',
        caption: 'Deep in debt, Charles Dickens wrote A Christmas Carol in just six weeks and paid for the gilt edges and binding himself.',
        durationSec: 15,
        motion: 'pan-right',
      },
      {
        id: 'dickens-3',
        imageUrl: '/src/assets/images/victorian_winter_hearth_1797738844810.jpg',
        imageAlt: 'Frosted Victorian parlor window looking toward a warm candlelit fireplace hearth',
        chapterLabel: '03 · A Lasting Tradition',
        caption: 'All 6,000 copies sold out by Christmas Eve. Dickens didn’t just write a ghost story—he gave the holiday its modern warmth and conscience.',
        durationSec: 14,
        motion: 'zoom-out',
      },
    ],
  },
  '07-20': {
    dateKey: '07-20',
    month: 7,
    day: 20,
    year: 1969,
    category: 'Science',
    title: 'Twenty-Five Seconds of Fuel Above the Moon',
    hook: 'As Eagle dropped toward the Sea of Tranquility on July 20, 1969, computer alarms flashed and the landing zone turned out to be a boulder field. Neil Armstrong skimmed past it manually and touched down with barely 25 seconds of fuel remaining.',
    location: 'Sea of Tranquility, Moon',
    coordinates: '0.6741° N, 23.4730° E',
    sourceLabel: 'NASA Apollo Archive & Wikipedia',
    sourceUrl: 'https://en.wikipedia.org/wiki/Apollo_11',
    youtubeUrl: 'https://youtube.com/@DateGlimpse',
    tiktokUrl: 'https://tiktok.com/@dateglimpse',
    totalDurationSec: 45,
    mood: 'lunar',
    scenes: [
      {
        id: 'apollo-1',
        imageUrl: '/src/assets/images/apollo_lunar_descent_1969_1797738845639.jpg',
        imageAlt: 'View through the Apollo 11 lunar module viewport toward the cratered lunar surface',
        chapterLabel: '01 · Final Descent',
        caption: 'Three minutes above the Moon, the guidance computer overloaded twice. Houston cleared them to keep flying—right toward a crater packed with boulders.',
        durationSec: 15,
        motion: 'zoom-in',
      },
      {
        id: 'apollo-2',
        imageUrl: '/src/assets/images/apollo_tranquility_surface_1797738847636.jpg',
        imageAlt: 'Gold-foil landing leg of the Apollo 11 lunar lander and crisp bootprints in lunar dust',
        chapterLabel: '02 · Tranquility Base',
        caption: 'Skimming low over the dust, Armstrong found flat ground with roughly 25 seconds of fuel left. At 20:17 UTC, humanity had landed on another world.',
        durationSec: 15,
        motion: 'pan-right',
      },
      {
        id: 'apollo-3',
        imageUrl: '/src/assets/images/earthrise_blue_marble_1969_1797738845765.jpg',
        imageAlt: 'Planet Earth rising blue and white over the bright curved lunar horizon in deep space',
        chapterLabel: '03 · Looking Homeward',
        caption: 'Over 650 million people watched live. We went to touch the Moon—and saw how small and fragile Earth truly is.',
        durationSec: 15,
        motion: 'zoom-out',
      },
    ],
  },
};

export const CURATED_EVENTS: Record<string, DateEventItem[]> = {
  '12-19': [
    {
      id: '12-19-a',
      year: 1903,
      category: 'Architecture',
      title: 'Williamsburg Bridge Opens Across the East River',
      summary: 'Connecting Manhattan and Brooklyn, the massive steel span became the longest suspension bridge in the world at the time of its opening.',
      location: 'New York City, USA',
      sourceUrl: 'https://en.wikipedia.org/wiki/Williamsburg_Bridge',
      wikiSlug: 'Williamsburg_Bridge',
    },
    {
      id: '12-19-b',
      year: 1972,
      category: 'Science',
      title: 'Apollo 17 Splashes Down in the Pacific',
      summary: 'Gene Cernan, Ronald Evans, and Harrison Schmitt returned safely to Earth, concluding the final crewed mission of the Apollo lunar program.',
      location: 'South Pacific Ocean',
      sourceUrl: 'https://en.wikipedia.org/wiki/Apollo_17',
      wikiSlug: 'Apollo_17',
    },
    {
      id: '12-19-c',
      year: 1998,
      category: 'Geography',
      title: 'Trans-Antarctic Expedition Milestones',
      summary: 'December marks peak austral summer in Antarctica—historically the narrow window when explorers and research stations open deep polar routes.',
      location: 'Antarctica',
      sourceUrl: 'https://en.wikipedia.org/wiki/History_of_Antarctica',
      wikiSlug: 'Antarctica',
    },
    {
      id: '12-19-d',
      year: 1984,
      category: 'History',
      title: 'Sino-British Joint Declaration Signed',
      summary: 'The treaty signed in Beijing established the framework for transferring Hong Kong back to Chinese sovereignty in July 1997.',
      location: 'Beijing, China',
      sourceUrl: 'https://en.wikipedia.org/wiki/Sino-British_Joint_Declaration',
      wikiSlug: 'Sino-British_Joint_Declaration',
    },
    {
      id: '12-19-e',
      year: 1997,
      category: 'Wonders',
      title: 'Titanic Premieres in North American Theaters',
      summary: 'James Cameron’s epic maritime drama began a record-breaking theatrical run that captivated global audiences for months.',
      location: 'Worldwide Release',
      sourceUrl: 'https://en.wikipedia.org/wiki/Titanic_(1997_film)',
      wikiSlug: 'RMS_Titanic',
    },
  ],
  '07-20': [
    {
      id: '07-20-a',
      year: 1976,
      category: 'Science',
      title: 'Viking 1 Touches Down on Mars',
      summary: 'Seven years to the day after Apollo 11 reached the Moon, NASA’s Viking 1 lander arrived safely on the Chryse Planitia plains of Mars.',
      location: 'Chryse Planitia, Mars',
      sourceUrl: 'https://en.wikipedia.org/wiki/Viking_1',
      wikiSlug: 'Viking_1',
    },
    {
      id: '07-20-b',
      year: 1924,
      category: 'Wonders',
      title: 'International Chess Federation Founded in Paris',
      summary: 'FIDE was established during the eighth unofficial Chess Olympiad, creating the governing body for modern international competition.',
      location: 'Paris, France',
      sourceUrl: 'https://en.wikipedia.org/wiki/FIDE',
      wikiSlug: 'FIDE',
    },
    {
      id: '07-20-c',
      year: 1951,
      category: 'Architecture',
      title: 'High-Altitude Alpine Dams Accelerate Across Europe',
      summary: 'Post-war engineering expanded monumental hydro dams across the Swiss and French Alps, transforming regional energy and mountain geography.',
      location: 'European Alps',
      sourceUrl: 'https://en.wikipedia.org/wiki/Grande_Dixence_Dam',
      wikiSlug: 'Grande_Dixence_Dam',
    },
    {
      id: '07-20-d',
      year: 1871,
      category: 'Geography',
      title: 'British Columbia Joins the Canadian Confederation',
      summary: 'Promised a transcontinental railway link to the east, the Pacific province joined Canada and reshaped North American geography.',
      location: 'Victoria, Canada',
      sourceUrl: 'https://en.wikipedia.org/wiki/British_Columbia',
      wikiSlug: 'British_Columbia',
    },
    {
      id: '07-20-e',
      year: 1944,
      category: 'History',
      title: 'The July 20 Plot in East Prussia',
      summary: 'A group of German military officers attempted to assassinate Adolf Hitler at the Wolf’s Lair headquarters.',
      location: 'Ketrzyn, Poland',
      sourceUrl: 'https://en.wikipedia.org/wiki/20_July_plot',
      wikiSlug: 'Wolf%27s_Lair',
    },
  ],
};

const BIRTH_YEAR_MILESTONES: BirthYearMilestone[] = [
  {year: 1969, title: 'First Humans Walk on the Moon', category: 'Science', summary: 'Apollo 11 landed in the Sea of Tranquility, and the earliest ARPANET packets traveled between UCLA and Stanford.'},
  {year: 1975, title: 'First Digital Camera Prototype Built', category: 'Science', summary: 'Engineer Steven Sasson assembled a portable 8-pound prototype that captured images onto cassette tape.'},
  {year: 1981, title: 'First Space Shuttle Launches', category: 'Science', summary: 'Space Shuttle Columbia lifted off from Kennedy Space Center, ushering in reusable orbital spacecraft.'},
  {year: 1989, title: 'The Fall of the Berlin Wall', category: 'History', summary: 'Border gates opened across Berlin, ending decades of division and reshaping the map of Europe.'},
  {year: 1990, title: 'Hubble Space Telescope Reaches Orbit', category: 'Science', summary: 'Deployed above Earth’s atmosphere, Hubble went on to photograph galaxies over 13 billion light-years away.'},
  {year: 1994, title: 'Channel Tunnel Opens Under the Sea', category: 'Architecture', summary: 'Rail service linked Britain and mainland Europe beneath the English Channel after six years of tunneling.'},
  {year: 1998, title: 'First Module of the ISS Launched', category: 'Science', summary: 'Construction began on the International Space Station, humanity’s longest continuously inhabited orbital outpost.'},
  {year: 2000, title: 'First Full Human Genome Draft Completed', category: 'Science', summary: 'International researchers published the first working blueprint of human DNA.'},
  {year: 2004, title: 'Mars Rovers Spirit and Opportunity Land', category: 'Geography', summary: 'Twin rovers began multi-year geological surveys across opposite sides of Mars.'},
  {year: 2010, title: 'Burj Khalifa Opens in Dubai', category: 'Architecture', summary: 'Rising 828 meters above the desert floor, it redefined the engineering limits of slender supertall towers.'},
  {year: 2015, title: 'New Horizons Flies Past Pluto', category: 'Science', summary: 'After a nine-year journey, NASA’s probe returned the first close-up images of Pluto’s icy plains.'},
  {year: 2021, title: 'James Webb Space Telescope Launches', category: 'Science', summary: 'A gold-coated infrared mirror unfolded a million miles from Earth to peer back into the earliest galaxies.'},
];

export function getBirthYearMilestone(birthYear: number): BirthYearMilestone {
  const exact = BIRTH_YEAR_MILESTONES.find((m) => m.year === birthYear);
  if (exact) return exact;
  // Find nearest decade milestone if exact year isn't listed
  let closest = BIRTH_YEAR_MILESTONES[0];
  let bestDiff = Math.abs(birthYear - closest.year);
  for (const item of BIRTH_YEAR_MILESTONES) {
    const diff = Math.abs(birthYear - item.year);
    if (diff < bestDiff) {
      bestDiff = diff;
      closest = item;
    }
  }
  return {
    ...closest,
    summary: `Closest archival anchor (${closest.year}): ${closest.summary}`,
    year: birthYear,
  };
}

function classifyText(text: string): ContentCategory {
  const t = text.toLowerCase();
  if (/bridge|cathedral|tower|dam|pyramid|tunnel|stadium|palace|temple|building|architecture|canal|skyscrap/.test(t)) {
    return 'Architecture';
  }
  if (/nasa|orbit|planet|moon|mars|telescope|dna|vaccine|physics|chemistry|scientist|Nobel|computer|rocket|space|quantum|atom|medicine|discover/.test(t)) {
    return 'Science';
  }
  if (/expedition|island|mountain|volcano|earthquake|river|ocean|antarctic|arctic|border|continent|desert|glacier|mount |sumit|peak/.test(t)) {
    return 'Geography';
  }
  if (/film|album|music|symphony|painting|museum|olympic|world cup|novel|book|opera|theater|chess|art|cinema/.test(t)) {
    return 'Wonders';
  }
  return 'History';
}

interface WikiOnThisDayResponse {
  selected?: Array<{
    text: string;
    year: number;
    pages?: Array<{
      content_urls?: {desktop?: {page?: string}};
      thumbnail?: {source?: string};
      extract?: string;
    }>;
  }>;
  events?: Array<{
    text: string;
    year: number;
    pages?: Array<{
      content_urls?: {desktop?: {page?: string}};
      thumbnail?: {source?: string};
      extract?: string;
    }>;
  }>;
}

export async function fetchWikipediaOnThisDay(
  month: number,
  day: number,
  signal?: AbortSignal
): Promise<DateEventItem[]> {
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  const url = `https://en.wikipedia.org/api/rest_v1/feed/onthisday/selected/${mm}/${dd}`;
  const res = await fetch(url, {
    signal,
    headers: {Accept: 'application/json'},
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = (await res.json()) as WikiOnThisDayResponse;
  const raw = data.selected ?? data.events ?? [];
  return raw.slice(0, 12).map((item, idx) => {
    const firstPage = item.pages?.[0];
    const cleanTitle = item.text.length > 78 ? `${item.text.slice(0, 75).trim()}…` : item.text;
    return {
      id: `wiki-${mm}-${dd}-${idx}`,
      year: item.year,
      category: classifyText(`${item.text} ${firstPage?.extract ?? ''}`),
      title: cleanTitle,
      summary: firstPage?.extract || item.text,
      sourceUrl: firstPage?.content_urls?.desktop?.page,
      thumbnailUrl: firstPage?.thumbnail?.source,
    };
  });
}

const summaryThumbCache = new Map<string, string | null>();

export async function fetchCuratedThumbnails(
  items: DateEventItem[],
  signal?: AbortSignal
): Promise<Record<string, string>> {
  const results: Record<string, string> = {};
  await Promise.all(
    items.map(async (item) => {
      if (!item.wikiSlug) return;
      if (summaryThumbCache.has(item.wikiSlug)) {
        const cached = summaryThumbCache.get(item.wikiSlug);
        if (cached) results[item.id] = cached;
        return;
      }
      try {
        const res = await fetch(
          `https://en.wikipedia.org/api/rest_v1/page/summary/${item.wikiSlug}`,
          {signal, headers: {Accept: 'application/json'}}
        );
        if (!res.ok) {
          summaryThumbCache.set(item.wikiSlug, null);
          return;
        }
        const data = (await res.json()) as {
          originalimage?: {source?: string};
          thumbnail?: {source?: string};
        };
        const url = data.thumbnail?.source ?? data.originalimage?.source ?? null;
        summaryThumbCache.set(item.wikiSlug, url);
        if (url) results[item.id] = url;
      } catch {
        // Silently skip on abort or offline network
      }
    })
  );
  return results;
}

interface RemoteCatalogEntry {
  dateKey?: string;
  year?: number;
  category?: ContentCategory;
  title?: string;
  ytDescription?: string;
  sourceUrl?: string;
  durationSec?: number;
  videoUrl?: string;
}

const VALID_CATEGORIES = new Set<ContentCategory>([
  'History',
  'Geography',
  'Science',
  'Architecture',
  'Wonders',
]);

export async function fetchRemoteCatalog(
  signal?: AbortSignal
): Promise<Record<string, GlimpseClip>> {
  const res = await fetch(CATALOG_URL, {
    signal,
    headers: {Accept: 'application/json'},
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = (await res.json()) as Record<string, RemoteCatalogEntry>;
  const mapped: Record<string, GlimpseClip> = {};

  for (const [key, entry] of Object.entries(data ?? {})) {
    const parsed = parseDateKey(key);
    if (!parsed || !entry?.videoUrl || !entry?.title) continue;
    const rawCat = entry.category;
    const category: ContentCategory =
      rawCat && VALID_CATEGORIES.has(rawCat) ? rawCat : 'History';
    const descLines = (entry.ytDescription ?? '')
      .split('\n\n')
      .map((s) => s.trim())
      .filter((s) => s && !s.startsWith('Watch ad-free') && !s.startsWith('Source:') && !s.startsWith('#'));

    mapped[key] = {
      dateKey: key,
      month: parsed.month,
      day: parsed.day,
      year: typeof entry.year === 'number' ? entry.year : TODAY_YEAR,
      category,
      title: entry.title,
      hook: descLines.join(' ') || entry.title,
      location: `${formatReadableDate(parsed.month, parsed.day)} Archive`,
      coordinates: `videos.dateglimpse.com/${key}.mp4`,
      sourceLabel: entry.sourceUrl ? 'Wikipedia Archive' : 'Backblaze B2 + Cloudflare CDN',
      sourceUrl: entry.sourceUrl || entry.videoUrl,
      youtubeUrl: 'https://youtube.com/@DateGlimpse',
      tiktokUrl: 'https://tiktok.com/@dateglimpse',
      totalDurationSec: typeof entry.durationSec === 'number' ? entry.durationSec : 30,
      mood: 'hearth',
      videoUrl: entry.videoUrl,
      scenes: [],
    };
  }

  return mapped;
}

export const config = {
  runtime: 'nodejs',
};

const USER_AGENT = 'DateGlimpse/1.0 (https://dateglimpse.com)';

interface WikiPage {
  title?: string;
  normalizedtitle?: string;
  extract?: string;
  content_urls?: {desktop?: {page?: string}};
  thumbnail?: {source?: string};
}

interface WikiEventRaw {
  year?: number;
  text?: string;
  pages?: WikiPage[];
}

interface WikiFeedResponse {
  selected?: WikiEventRaw[];
  events?: WikiEventRaw[];
  births?: WikiEventRaw[];
}

const NOISE_RE =
  /\b(earthquake|tsunami|massacre|shooting|genocide|bombing|plane crash|air crash|train crash|derails|tornado|hurricane|cyclone|wildfire|famine|riot|lynching|execution|executed|assassinated|murder|killed|terrorist|attack kills|hijack|suicide|explosion|eruption|flood kills|cholera|plague|outbreak)\b/i;

const POSITIVE_RE =
  /\b(invent|discover|patent|launch|orbit|moon|apollo|space|rocket|science|nobel|publish|novel|book|film|music|symphony|first|opened|founded|established|treaty|independence|constitution|bridge|telescope|computer|internet|website|radio|television|telephone|flight|record|medal|olympic|explore|expedition|architect|museum|university|library|vaccine|penicillin|satellite|planet|mars)\b/i;

function scoreEvent(ev: WikiEventRaw): number {
  const text = ev.text || '';
  if (!text || NOISE_RE.test(text)) return -100;
  let score = 0;
  if (POSITIVE_RE.test(text)) score += 35;
  if (typeof ev.year === 'number' && ev.year >= 1800) score += 10;
  if (typeof ev.year === 'number' && ev.year >= 1900) score += 8;
  const page = ev.pages?.[0];
  if (page?.thumbnail?.source) score += 12;
  if (text.length >= 45 && text.length <= 220) score += 8;
  return score;
}

function serializeEvent(ev: WikiEventRaw) {
  const page = ev.pages?.[0];
  return {
    year: typeof ev.year === 'number' ? ev.year : null,
    text: String(ev.text || '').trim(),
    title: page?.normalizedtitle || page?.title?.replaceAll('_', ' ') || null,
    url: page?.content_urls?.desktop?.page || null,
    thumbnail: page?.thumbnail?.source || null,
  };
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const monthRaw = url.searchParams.get('month') || '';
  const dayRaw = url.searchParams.get('day') || '';
  const yearRaw = url.searchParams.get('year');

  const month = Number(monthRaw);
  const day = Number(dayRaw);
  const targetYear = yearRaw && /^\d{4}$/.test(yearRaw) ? Number(yearRaw) : null;

  if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(day) || day < 1 || day > 31) {
    return Response.json(
      {error: 'Invalid month or day parameter. Expected month=01..12&day=01..31.'},
      {status: 400}
    );
  }

  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');

  try {
    const upstream = await fetch(
      `https://en.wikipedia.org/api/rest_v1/feed/onthisday/all/${mm}/${dd}`,
      {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(8000),
      }
    );

    if (!upstream.ok) {
      console.error('capsule-history upstream error', {status: upstream.status, mm, dd});
      return Response.json(
        {error: 'Historical archive temporarily unavailable.'},
        {status: 502, headers: {'Cache-Control': 'public, s-maxage=300'}}
      );
    }

    const data = (await upstream.json()) as WikiFeedResponse;
    const combined = [...(data.selected ?? []), ...(data.events ?? [])];

    // Deduplicate by text snippet
    const seen = new Set<string>();
    const uniqueEvents: WikiEventRaw[] = [];
    for (const ev of combined) {
      const key = String(ev.text || '').toLowerCase().slice(0, 64);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      uniqueEvents.push(ev);
    }

    // Check for exact Same-Year Milestone (allow clean non-extreme event even if not POSITIVE_RE)
    let sameYearMilestone = null;
    if (targetYear !== null) {
      const sameYearMatches = uniqueEvents
        .filter((ev) => ev.year === targetYear && !NOISE_RE.test(ev.text || ''))
        .sort((a, b) => scoreEvent(b) - scoreEvent(a));
      if (sameYearMatches.length > 0) {
        sameYearMilestone = serializeEvent(sameYearMatches[0]);
      }
    }

    // Top curated events (exclude noise and avoid duplicating sameYearMilestone)
    const rankedEvents = uniqueEvents
      .filter((ev) => scoreEvent(ev) > -50)
      .filter((ev) => !sameYearMilestone || ev.text !== sameYearMilestone.text)
      .sort((a, b) => scoreEvent(b) - scoreEvent(a))
      .slice(0, 6)
      .map(serializeEvent);

    // Top notable births (preferring ones with thumbnails & science/arts/sports/leadership cues)
    const rankedBirths = (data.births ?? [])
      .filter((b) => b.text && !NOISE_RE.test(b.text))
      .sort((a, b) => {
        const sa = (a.pages?.[0]?.thumbnail?.source ? 12 : 0) + (POSITIVE_RE.test(a.text || '') ? 8 : 0) + ((a.year ?? 0) >= 1880 ? 6 : 0);
        const sb = (b.pages?.[0]?.thumbnail?.source ? 12 : 0) + (POSITIVE_RE.test(b.text || '') ? 8 : 0) + ((b.year ?? 0) >= 1880 ? 6 : 0);
        return sb - sa;
      })
      .slice(0, 4)
      .map(serializeEvent);

    return Response.json(
      {
        month: mm,
        day: dd,
        targetYear,
        sameYearMilestone,
        events: rankedEvents,
        births: rankedBirths,
        sourceUrl: `https://en.wikipedia.org/wiki/${mm}/${dd}`,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
        },
      }
    );
  } catch (err) {
    console.error('capsule-history fetch failed', {mm, dd, err: String(err)});
    return Response.json(
      {error: 'Could not reach Wikipedia historical feed.'},
      {status: 504, headers: {'Cache-Control': 'public, s-maxage=120'}}
    );
  }
}

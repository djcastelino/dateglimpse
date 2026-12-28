export const config = {
  runtime: 'nodejs',
};

const USER_AGENT = 'DateGlimpse/1.0 (https://dateglimpse.com)';

interface OpenLibraryDoc {
  title?: string;
  author_name?: string[];
  cover_i?: number;
  first_publish_year?: number;
  key?: string;
}

interface OpenLibraryResponse {
  docs?: OpenLibraryDoc[];
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const yearRaw = url.searchParams.get('year') || '';
  const year = Number(yearRaw);
  const maxYear = new Date().getUTCFullYear();

  if (!/^\d{4}$/.test(yearRaw) || !Number.isInteger(year) || year < 1800 || year > maxYear) {
    return Response.json(
      {error: `Invalid year. Expected 1800..${maxYear}.`},
      {status: 400}
    );
  }

  const endpoint =
    `https://openlibrary.org/search.json?q=first_publish_year%3A${year}` +
    `&sort=rating&limit=10&fields=title,author_name,cover_i,first_publish_year,key`;

  try {
    const upstream = await fetch(endpoint, {
      headers: {'User-Agent': USER_AGENT, Accept: 'application/json'},
      signal: AbortSignal.timeout(8000),
    });

    if (!upstream.ok) {
      console.error('capsule-books upstream error', {status: upstream.status, year});
      return Response.json(
        {error: 'Open Library catalog temporarily unavailable.'},
        {status: 502, headers: {'Cache-Control': 'public, s-maxage=300'}}
      );
    }

    const data = (await upstream.json()) as OpenLibraryResponse;
    const seen = new Set<string>();
    const books = [];

    for (const doc of data.docs ?? []) {
      const title = String(doc.title || '').trim();
      if (!title) continue;
      const norm = title.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!norm || seen.has(norm)) continue;
      seen.add(norm);

      books.push({
        title,
        author: doc.author_name?.[0] || 'Unknown Author',
        year: doc.first_publish_year || year,
        coverUrl:
          typeof doc.cover_i === 'number' && doc.cover_i > 0
            ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
            : null,
        openLibraryUrl: doc.key ? `https://openlibrary.org${doc.key}` : `https://openlibrary.org/search?q=${encodeURIComponent(title)}`,
      });
      if (books.length >= 6) break;
    }

    return Response.json(
      {year, books},
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=86400',
        },
      }
    );
  } catch (err) {
    console.error('capsule-books fetch failed', {year, err: String(err)});
    return Response.json(
      {error: 'Could not reach Open Library right now.'},
      {status: 504, headers: {'Cache-Control': 'public, s-maxage=120'}}
    );
  }
}

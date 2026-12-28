export const config = {
  runtime: 'nodejs',
};

const USER_AGENT = 'DateGlimpse/1.0 (https://dateglimpse.com)';

interface NasaPowerResponse {
  properties?: {
    parameter?: {
      T2M_MAX?: Record<string, number>;
      T2M_MIN?: Record<string, number>;
      PRECTOTCORR?: Record<string, number>;
    };
  };
}

function cToF(c: number): number {
  return Math.round(((c * 9) / 5 + 32) * 10) / 10;
}

function classifyCondition(precipMm: number): 'Dry' | 'Light Rain' | 'Rainy' {
  if (precipMm < 0.5) return 'Dry';
  if (precipMm <= 5.0) return 'Light Rain';
  return 'Rainy';
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const date = url.searchParams.get('date') || '';
  const latRaw = url.searchParams.get('lat');
  const lonRaw = url.searchParams.get('lon');

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return Response.json({error: 'Invalid date. Expected YYYY-MM-DD.'}, {status: 400});
  }

  const lat = Number(latRaw);
  const lon = Number(lonRaw);
  if (
    latRaw === null ||
    lonRaw === null ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    return Response.json({error: 'Invalid lat/lon coordinates.'}, {status: 400});
  }

  if (date < '1981-01-01') {
    return Response.json(
      {
        available: false,
        reason: 'pre_1981',
        message: 'NASA satellite weather records begin on January 1, 1981.',
      },
      {status: 200, headers: {'Cache-Control': 'public, s-maxage=604800'}}
    );
  }

  const todayUtc = new Date();
  const parsedMs = Date.parse(`${date}T00:00:00Z`);
  const ageDays = (todayUtc.getTime() - parsedMs) / 86400000;
  if (ageDays < 7) {
    return Response.json(
      {
        available: false,
        reason: 'too_recent',
        message: 'NASA POWER daily satellite records finalize about 7 days after observation.',
      },
      {status: 200, headers: {'Cache-Control': 'public, s-maxage=3600'}}
    );
  }

  const yyyymmdd = date.replaceAll('-', '');
  const endpoint =
    `https://power.larc.nasa.gov/api/temporal/daily/point` +
    `?parameters=T2M_MAX,T2M_MIN,PRECTOTCORR&community=RE` +
    `&longitude=${lon.toFixed(4)}&latitude=${lat.toFixed(4)}` +
    `&start=${yyyymmdd}&end=${yyyymmdd}&format=JSON`;

  try {
    const upstream = await fetch(endpoint, {
      headers: {'User-Agent': USER_AGENT, Accept: 'application/json'},
      signal: AbortSignal.timeout(8000),
    });

    if (!upstream.ok) {
      console.error('capsule-weather upstream error', {status: upstream.status, date, lat, lon});
      return Response.json(
        {
          available: false,
          reason: 'upstream_error',
          message: 'NASA POWER weather archive is temporarily busy. Please try again in a moment.',
        },
        {status: 200, headers: {'Cache-Control': 'public, s-maxage=120'}}
      );
    }

    const data = (await upstream.json()) as NasaPowerResponse;
    const params = data.properties?.parameter;
    const tMax = params?.T2M_MAX?.[yyyymmdd];
    const tMin = params?.T2M_MIN?.[yyyymmdd];
    const precip = params?.PRECTOTCORR?.[yyyymmdd];

    if (
      typeof tMax !== 'number' ||
      typeof tMin !== 'number' ||
      tMax <= -900 ||
      tMin <= -900
    ) {
      return Response.json(
        {
          available: false,
          reason: 'no_data',
          message: 'Satellite weather observations are unavailable for this exact date and location.',
        },
        {status: 200, headers: {'Cache-Control': 'public, s-maxage=86400'}}
      );
    }

    const precipMm = typeof precip === 'number' && precip >= 0 ? Math.round(precip * 10) / 10 : 0;
    const highC = Math.round(tMax * 10) / 10;
    const lowC = Math.round(tMin * 10) / 10;

    return Response.json(
      {
        available: true,
        date,
        lat: Math.round(lat * 10000) / 10000,
        lon: Math.round(lon * 10000) / 10000,
        highC,
        lowC,
        highF: cToF(highC),
        lowF: cToF(lowC),
        precipMm,
        condition: classifyCondition(precipMm),
        source: 'NASA POWER Satellite Climatology',
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=604800',
        },
      }
    );
  } catch (err) {
    console.error('capsule-weather fetch failed', {date, lat, lon, err: String(err)});
    return Response.json(
      {
        available: false,
        reason: 'timeout',
        message: 'NASA POWER took too long to respond. Try refreshing this card shortly.',
      },
      {status: 200, headers: {'Cache-Control': 'public, s-maxage=120'}}
    );
  }
}

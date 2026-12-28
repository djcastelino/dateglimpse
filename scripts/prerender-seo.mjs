import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dataDir = path.join(rootDir, 'src', 'data');
const distDir = path.join(rootDir, 'dist');
const SITE = 'https://dateglimpse.com';
const OG_IMAGE = `${SITE}/og-card.png`;

const MONTH_SLUGS = [
  'january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december',
];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const HANDCRAFTED_12_19 = {
  dateKey: '12-19',
  year: 1843,
  category: 'History',
  title: 'A Christmas Carol',
  ytDescription:
    'On December 19, 1843, Charles Dickens published A Christmas Carol in London—selling out all 6,000 copies by Christmas Eve and forever shaping how the world celebrates the season.',
  sourceUrl: 'https://en.wikipedia.org/wiki/A_Christmas_Carol',
  durationSec: 45,
  videoUrl: 'https://videos.dateglimpse.com/12-19.mp4',
};

function readJson(filename) {
  return JSON.parse(fs.readFileSync(path.join(dataDir, filename), 'utf-8'));
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function dateKeyToSlug(dk) {
  const [mm, dd] = dk.split('-').map(Number);
  return `${MONTH_SLUGS[mm - 1]}-${dd}`;
}

function dateKeyToReadable(dk) {
  const [mm, dd] = dk.split('-').map(Number);
  return `${MONTH_NAMES[mm - 1]} ${dd}`;
}

function cleanStoryText(raw) {
  if (!raw) return '';
  return String(raw)
    .replace(/\s*\(pictured\)\s*/gi, ' ')
    .replace(/Watch ad-free[^\n]*/gi, '')
    .replace(/#\w+/g, '')
    .replace(/\n{2,}/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function breadcrumbLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${SITE}${item.path}`,
    })),
  };
}

function formatYear(y) {
  return y < 0 ? `${Math.abs(y)} BCE` : String(y);
}

const objects = readJson('objects.json');
const dispatches = readJson('dispatches.json');
const races = readJson('races.json');
const blunders = readJson('blunders.json');
const crosslinksIdx = readJson('crosslinks-index.json');
const catalogRaw = fs.existsSync(path.join(dataDir, 'catalog-snapshot.json'))
  ? readJson('catalog-snapshot.json')
  : {};
const catalog = {'12-19': HANDCRAFTED_12_19, ...catalogRaw};

const allDateKeys = [];
for (let m = 0; m < 12; m++) {
  for (let d = 1; d <= DAYS_IN_MONTH[m]; d++) {
    allDateKeys.push(`${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
}

const templatePath = path.join(distDir, 'index.html');
if (!fs.existsSync(templatePath)) {
  throw new Error('dist/index.html not found — run vite build before prerender-seo.mjs');
}
const baseTemplate = fs.readFileSync(templatePath, 'utf-8');

function renderPage({routePath, title, description, ogType = 'article', jsonLd = [], bodyHtml}) {
  const canonical = `${SITE}${routePath}`;
  const ldBlocks = jsonLd
    .map(
      (block) =>
        `    <script type="application/ld+json">${JSON.stringify(block).replaceAll('</script', '<\\/script')}</script>`
    )
    .join('\n');

  let html = baseTemplate;
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`);
  html = html.replace(
    /<meta name="description" content="[^"]*"\s*\/>/,
    `<meta name="description" content="${escapeHtml(description)}" />`
  );
  html = html.replace(
    /<link rel="canonical" href="[^"]*"\s*\/>/,
    `<link rel="canonical" href="${canonical}" />`
  );
  html = html.replace(
    /<meta property="og:title" content="[^"]*"\s*\/>/,
    `<meta property="og:title" content="${escapeHtml(title)}" />`
  );
  html = html.replace(
    /<meta property="og:description" content="[^"]*"\s*\/>/,
    `<meta property="og:description" content="${escapeHtml(description)}" />`
  );
  html = html.replace(
    /<meta property="og:type" content="[^"]*"\s*\/>/,
    `<meta property="og:type" content="${ogType}" />`
  );
  html = html.replace(
    /<meta property="og:url" content="[^"]*"\s*\/>/,
    `<meta property="og:url" content="${canonical}" />`
  );
  html = html.replace(
    /<meta name="twitter:title" content="[^"]*"\s*\/>/,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`
  );
  html = html.replace(
    /<meta name="twitter:description" content="[^"]*"\s*\/>/,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`
  );
  html = html.replace(
    /<meta property="og:image" content="[^"]*"\s*\/>/,
    `<meta property="og:image" content="${OG_IMAGE}" />`
  );
  html = html.replace('</head>', `${ldBlocks}\n  </head>`);
  html = html.replace(
    '<div id="root"></div>',
    `<div id="root">${bodyHtml}</div>`
  );

  const outFile =
    routePath === '/'
      ? path.join(distDir, 'index.html')
      : path.join(distDir, routePath.slice(1), 'index.html');
  fs.mkdirSync(path.dirname(outFile), {recursive: true});
  fs.writeFileSync(outFile, html, 'utf-8');
}

const pages = [];

// Home (/) with 12-month jump ring for instant Google discovery of all 366 /on-this-day pages
const monthJumpLinks = MONTH_SLUGS.map(
  (ms, idx) => `<li><a href="/on-this-day/${ms}-1">${MONTH_NAMES[idx]} 1 in History</a></li>`
).join('');

pages.push({
  routePath: '/',
  title: 'DateGlimpse — On This Day in History Videos & Interactive Timelines',
  description:
    'Ad-free daily history videos across all 366 calendar days, plus 400 interactive Object Dominoes, Primary-Source Dispatches, Data Races, and Blunder blueprints.',
  ogType: 'website',
  jsonLd: [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'DateGlimpse',
      url: `${SITE}/`,
      description:
        'Ad-free, no-login interactive History & Timeline Playground covering all 366 calendar days.',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'DateGlimpse',
      url: `${SITE}/`,
      logo: `${SITE}/icons/icon.svg`,
      sameAs: ['https://youtube.com/@DateGlimpse', 'https://tiktok.com/@dateglimpse'],
    },
  ],
  bodyHtml: `<main><h1>DateGlimpse — On This Day in History Videos &amp; Interactive Timelines</h1><p>Ad-free daily stories in under 60 seconds across all 366 calendar days (including Feb 29), plus four interactive rooms with 400 deep-dive experiences.</p><nav><ul><li><a href="/objects">How Everyday Objects Changed History (100 Timelines)</a></li><li><a href="/dispatches">Primary-Source History Transcripts (100 Archives)</a></li><li><a href="/races">Interactive Historical Data Races (100 Charts)</a></li><li><a href="/blunders">Famous Engineering Disasters &amp; Blunders (100 Cases)</a></li><li><a href="/daily">Daily 60-Second History Quiz</a></li></ul></nav><section><h2>Browse the 366-Day Calendar</h2><ul>${monthJumpLinks}</ul></section></main>`,
});

// /capsule + 5 featured landmark deep-links
const CAPSULE_FEATURED = [
  {iso: '1969-07-20', label: 'Apollo 11 Moon Landing'},
  {iso: '1989-11-09', label: 'Fall of the Berlin Wall'},
  {iso: '1991-08-06', label: 'First Website Goes Live'},
  {iso: '1928-09-28', label: 'Penicillin Discovered'},
  {iso: '2007-06-29', label: 'First iPhone Released'},
];

pages.push({
  routePath: '/capsule',
  title: 'Date Time Capsule — Moon Phase, Weather, History & Books for Any Date | DateGlimpse',
  description:
    'Enter any birthday, wedding, or historic date since 1800 to unlock its day of week, moon phase, historic headlines, NASA satellite weather, notable books, and public-domain era audio.',
  ogType: 'website',
  jsonLd: [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'DateGlimpse Date Time Capsule',
      url: `${SITE}/capsule`,
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Any',
      offers: {'@type': 'Offer', price: '0', priceCurrency: 'USD'},
      description:
        'Generate a free magazine-style Time Capsule for any date from 1800 to today with moon phase, history, NASA weather, books, and public-domain audio.',
    },
    breadcrumbLd([
      {name: 'Home', path: '/'},
      {name: 'Date Time Capsule', path: '/capsule'},
    ]),
  ],
  bodyHtml: `<main><article><h1>Date Time Capsule</h1><p>Enter any date from 1800 to today for an instant magazine-style snapshot: day of week, astronomical moon phase, historic headlines, NASA POWER weather, books published that year, and iconic era audio.</p><h2>Featured Time Capsules</h2><ul>${CAPSULE_FEATURED.map(
    (f) => `<li><a href="/capsule/${f.iso}">${escapeHtml(f.iso)} — ${escapeHtml(f.label)}</a></li>`
  ).join('')}</ul></article></main>`,
});

for (const feat of CAPSULE_FEATURED) {
  pages.push({
    routePath: `/capsule/${feat.iso}`,
    title: `Date Time Capsule: ${feat.iso} (${feat.label}) | DateGlimpse`,
    description: `Explore the ${feat.iso} Time Capsule (${feat.label}): day of week, exact moon phase, historic headlines, books published that year, and public-domain era audio.`,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: `Date Time Capsule: ${feat.iso} — ${feat.label}`,
        description: `Complete historical snapshot for ${feat.iso} (${feat.label}).`,
        url: `${SITE}/capsule/${feat.iso}`,
        image: OG_IMAGE,
        publisher: {'@type': 'Organization', name: 'DateGlimpse', url: SITE},
      },
      breadcrumbLd([
        {name: 'Home', path: '/'},
        {name: 'Date Time Capsule', path: '/capsule'},
        {name: `${feat.iso} · ${feat.label}`, path: `/capsule/${feat.iso}`},
      ]),
    ],
    bodyHtml: `<main><article><h1>Date Time Capsule: ${escapeHtml(feat.iso)} — ${escapeHtml(feat.label)}</h1><p>Open the full interactive capsule for ${escapeHtml(feat.iso)} including astronomical moon phase, days elapsed, historic events, books published that year, and decade audio.</p><p><a href="/capsule">Create your own Date Time Capsule</a></p></article></main>`,
  });
}

// /daily
pages.push({
  routePath: '/daily',
  title: 'Daily 60-Second History Quiz & Trivia Challenge | DateGlimpse',
  description:
    'Play a fresh 60-second history challenge rotating Mon–Sun across Object Dominoes, Primary-Source Dispatches, Data Races, and Engineering Blunders.',
  ogType: 'website',
  jsonLd: [
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'Daily 60-Second History Quiz & Trivia Challenge',
      url: `${SITE}/daily`,
      description:
        'One rotating 60-second daily history quiz across four interactive rooms with local streak tracking.',
    },
    breadcrumbLd([
      {name: 'Home', path: '/'},
      {name: 'Daily Quiz', path: '/daily'},
    ]),
  ],
  bodyHtml: `<main><article><h1>Daily 60-Second History Quiz &amp; Trivia Challenge</h1><p>One rotating 60-second challenge every day across Object Dominoes, Primary-Source Dispatches, Data Races, and Engineering Blunders. Zero login, zero ads.</p><p><a href="/">Back to DateGlimpse</a></p></article></main>`,
});

// 366 /on-this-day/[month-day] pages with VideoObject JSON-LD
for (let i = 0; i < allDateKeys.length; i++) {
  const dk = allDateKeys[i];
  const prevDk = allDateKeys[(i - 1 + allDateKeys.length) % allDateKeys.length];
  const nextDk = allDateKeys[(i + 1) % allDateKeys.length];
  const slug = dateKeyToSlug(dk);
  const readable = dateKeyToReadable(dk);
  const entry = catalog[dk];
  const linkedRooms = crosslinksIdx.byDate?.[dk] ?? [];

  const storyText = entry ? cleanStoryText(entry.ytDescription) : '';
  const durationSec = Math.max(15, Math.round(entry?.durationSec || 35));
  const title = entry
    ? `On This Day ${readable} in History (${entry.year}: ${entry.title}) | DateGlimpse`
    : `On This Day ${readable} in History — Daily Story | DateGlimpse`;
  const description = entry
    ? `What happened on ${readable} in history? Watch our ${durationSec}s story on ${entry.title} (${entry.year}), explore archival photos, and browse linked interactive timelines.`
    : `Explore what happened on ${readable} in history with ad-free stories, archival photos, and interactive timelines on DateGlimpse.`;

  const jsonLd = [];
  if (entry?.videoUrl) {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'VideoObject',
      name: `${readable} in History: ${entry.title} (${entry.year})`,
      description: storyText || description,
      thumbnailUrl: OG_IMAGE,
      uploadDate: '2026-12-27T00:00:00Z',
      duration: `PT${durationSec}S`,
      contentUrl: entry.videoUrl,
      embedUrl: `${SITE}/on-this-day/${slug}`,
      publisher: {
        '@type': 'Organization',
        name: 'DateGlimpse',
        logo: {'@type': 'ImageObject', url: `${SITE}/icons/icon.svg`},
      },
    });
  }
  jsonLd.push({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: entry ? `${readable} in History: ${entry.title} (${entry.year})` : `${readable} in History`,
    description,
    url: `${SITE}/on-this-day/${slug}`,
    image: OG_IMAGE,
    publisher: {'@type': 'Organization', name: 'DateGlimpse', url: SITE},
  });
  jsonLd.push(
    breadcrumbLd([
      {name: 'Home', path: '/'},
      {name: 'On This Day', path: '/'},
      {name: readable, path: `/on-this-day/${slug}`},
    ])
  );

  const relatedHtml = linkedRooms.length
    ? `<section><h2>Interactive Timelines Linked to ${escapeHtml(readable)}</h2><ul>${linkedRooms
        .map(
          (lr) =>
            `<li><a href="${escapeHtml(lr.href)}">${escapeHtml(lr.title)}</a> (${escapeHtml(lr.roomLabel)})</li>`
        )
        .join('')}</ul></section>`
    : '';

  pages.push({
    routePath: `/on-this-day/${slug}`,
    title,
    description,
    jsonLd,
    bodyHtml: `<main><article><h1>On This Day ${escapeHtml(readable)} in History${entry ? `: ${escapeHtml(entry.title)} (${entry.year})` : ''}</h1>${
      storyText ? `<p>${escapeHtml(storyText)}</p>` : `<p>${escapeHtml(description)}</p>`
    }${
      entry?.sourceUrl
        ? `<p><a href="${escapeHtml(entry.sourceUrl)}" rel="noopener noreferrer">Source: Wikipedia — ${escapeHtml(entry.title)}</a></p>`
        : ''
    }${relatedHtml}<nav><a href="/on-this-day/${dateKeyToSlug(prevDk)}">Previous Day: ${escapeHtml(dateKeyToReadable(prevDk))}</a> · <a href="/on-this-day/${dateKeyToSlug(nextDk)}">Next Day: ${escapeHtml(dateKeyToReadable(nextDk))}</a></nav></article></main>`,
  });
}

// /objects hub
pages.push({
  routePath: '/objects',
  title: 'How Everyday Objects Changed History (100 Interactive Timelines) | DateGlimpse',
  description:
    'Explore 100 everyday objects—from Nutmeg and Glass to Eyeglasses and GPS—with interactive 5-step domino timelines linking into the 366-day calendar.',
  ogType: 'website',
  jsonLd: [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'How Everyday Objects Changed History',
      url: `${SITE}/objects`,
      description: '100 microhistory & butterfly-effect domino timelines for everyday objects.',
    },
    breadcrumbLd([
      {name: 'Home', path: '/'},
      {name: 'Objects', path: '/objects'},
    ]),
  ],
  bodyHtml: `<main><h1>How Everyday Objects Changed History</h1><p>Explore 100 ordinary things that quietly rewrote global history.</p><ul>${objects
    .map(
      (o) =>
        `<li><a href="/objects/${escapeHtml(o.slug)}">${escapeHtml(o.name)} (${escapeHtml(o.era)})</a> — ${escapeHtml(o.tagline)}</li>`
    )
    .join('')}</ul></main>`,
});

// /objects/:slug
for (const o of objects) {
  pages.push({
    routePath: `/objects/${o.slug}`,
    title: `History of ${o.name}: 5 Turning Points That Changed the World | DateGlimpse`,
    description: `${o.tagline} Explore the 5-step interactive timeline from ${o.era} on DateGlimpse.`,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: `History of ${o.name}: ${o.tagline}`,
        description: o.summary,
        url: `${SITE}/objects/${o.slug}`,
        image: OG_IMAGE,
        publisher: {'@type': 'Organization', name: 'DateGlimpse', url: SITE},
      },
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: `${o.name} 5-Step Turning Points`,
        itemListElement: o.dominoes.map((s) => ({
          '@type': 'ListItem',
          position: s.step,
          name: `${s.year}: ${s.headline}`,
          description: s.detail,
        })),
      },
      breadcrumbLd([
        {name: 'Home', path: '/'},
        {name: 'Objects', path: '/objects'},
        {name: o.name, path: `/objects/${o.slug}`},
      ]),
    ],
    bodyHtml: `<main><article><h1>History of ${escapeHtml(o.name)}: 5 Turning Points</h1><p>${escapeHtml(o.summary)}</p><ol>${o.dominoes
      .map(
        (s) =>
          `<li><h2>${s.year} · ${escapeHtml(s.headline)}</h2><p>${escapeHtml(s.detail)}</p><a href="/on-this-day/${dateKeyToSlug(s.dateKey)}">Watch ${escapeHtml(s.displayDate)} in History</a></li>`
      )
      .join('')}</ol><p><a href="/objects">All 100 Object Timelines</a></p></article></main>`,
  });
}

// /dispatches hub
pages.push({
  routePath: '/dispatches',
  title: 'Primary-Source History Transcripts & Secret Ciphers (100 Archives) | DateGlimpse',
  description:
    'Replay 100 authentic public-domain archives—Titanic wireless logs, Apollo 11, Miracle on the Hudson, and cracked wartime ciphers—with hidden context.',
  ogType: 'website',
  jsonLd: [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Primary-Source History Transcripts & Secret Ciphers',
      url: `${SITE}/dispatches`,
      description: '100 verbatim public-domain historical transcripts replayed line by line.',
    },
    breadcrumbLd([
      {name: 'Home', path: '/'},
      {name: 'Dispatches', path: '/dispatches'},
    ]),
  ],
  bodyHtml: `<main><h1>Primary-Source History Transcripts &amp; Secret Ciphers</h1><p>100 historical archives replayed line by line with context.</p><ul>${dispatches
    .map(
      (d) =>
        `<li><a href="/dispatches/${escapeHtml(d.slug)}">${escapeHtml(d.title)} (${escapeHtml(d.displayDate)})</a> — ${escapeHtml(d.summary)}</li>`
    )
    .join('')}</ul></main>`,
});

// /dispatches/:slug
for (const d of dispatches) {
  pages.push({
    routePath: `/dispatches/${d.slug}`,
    title: `${d.title} (${d.displayDate}): Full Transcript & Context | DateGlimpse`,
    description: `${d.summary} Replay verbatim public-domain messages with hidden context and a shareable telegram card.`,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: `${d.title} (${d.displayDate})`,
        description: d.summary,
        url: `${SITE}/dispatches/${d.slug}`,
        image: OG_IMAGE,
        publisher: {'@type': 'Organization', name: 'DateGlimpse', url: SITE},
      },
      breadcrumbLd([
        {name: 'Home', path: '/'},
        {name: 'Dispatches', path: '/dispatches'},
        {name: d.title, path: `/dispatches/${d.slug}`},
      ]),
    ],
    bodyHtml: `<main><article><h1>${escapeHtml(d.title)} (${escapeHtml(d.displayDate)})</h1><p>${escapeHtml(d.summary)}</p><ol>${d.messages
      .map(
        (m) =>
          `<li><strong>${escapeHtml(m.timestamp)} · ${escapeHtml(m.sender)}:</strong> ${escapeHtml(m.text)} <em>(${escapeHtml(m.hiddenContext)})</em></li>`
      )
      .join('')}</ol><p>Source: ${escapeHtml(d.sourceCredit)}</p><p><a href="/on-this-day/${dateKeyToSlug(d.dateKey)}">Watch ${escapeHtml(d.displayDate)} in History</a></p></article></main>`,
  });
}

// /races hub
pages.push({
  routePath: '/races',
  title: 'Interactive Historical Data Charts & Timeline Races (100 Charts) | DateGlimpse',
  description:
    'Play and scrub 100 smooth animated historical bar-chart races: Largest Cities, Fastest Trains, Tallest Structures, and Best-Selling Consoles.',
  ogType: 'website',
  jsonLd: [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Interactive Historical Data Charts & Timeline Races',
      url: `${SITE}/races`,
      description: '100 interactive scrubbable historical bar-chart races across millennia.',
    },
    breadcrumbLd([
      {name: 'Home', path: '/'},
      {name: 'Data Races', path: '/races'},
    ]),
  ],
  bodyHtml: `<main><h1>Interactive Historical Data Charts &amp; Timeline Races</h1><p>Scrub across centuries and tap any bar to see why it surged or collapsed.</p><ul>${races
    .map(
      (r) =>
        `<li><a href="/races/${escapeHtml(r.slug)}">${escapeHtml(r.title)} (${formatYear(r.startYear)}–${formatYear(r.endYear)})</a> — ${escapeHtml(r.subtitle)}</li>`
    )
    .join('')}</ul></main>`,
});

// /races/:slug
for (const r of races) {
  pages.push({
    routePath: `/races/${r.slug}`,
    title: `${r.title} (${formatYear(r.startYear)}–${formatYear(r.endYear)}) Interactive Chart | DateGlimpse`,
    description: `${r.subtitle} Scrub the interactive 60fps chart and tap any bar to see why it surged or collapsed.`,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Dataset',
        name: r.title,
        description: r.subtitle,
        url: `${SITE}/races/${r.slug}`,
        temporalCoverage: `${r.startYear}/${r.endYear}`,
        creator: {'@type': 'Organization', name: 'DateGlimpse', url: SITE},
      },
      breadcrumbLd([
        {name: 'Home', path: '/'},
        {name: 'Data Races', path: '/races'},
        {name: r.title, path: `/races/${r.slug}`},
      ]),
    ],
    bodyHtml: `<main><article><h1>${escapeHtml(r.title)} (${formatYear(r.startYear)}–${formatYear(r.endYear)})</h1><p>${escapeHtml(r.subtitle)} (${escapeHtml(r.unit)})</p><ul>${r.frames
      .map((f) => {
        const leader = [...f.entries].sort((a, b) => b.value - a.value)[0];
        return `<li><strong>${escapeHtml(f.label ?? formatYear(f.year))}:</strong> #1 ${escapeHtml(leader.label)} — ${escapeHtml(leader.note)}</li>`;
      })
      .join('')}</ul><p>Sources: ${escapeHtml(r.sourceCredit)}</p></article></main>`,
  });
}

// /blunders hub
pages.push({
  routePath: '/blunders',
  title: 'Famous Engineering Disasters & Historic Blunders Explained (100 Cases) | DateGlimpse',
  description:
    'Interactive Spot-the-Fatal-Flaw museum covering 100 real engineering failures, software bugs, near-misses, and billion-dollar business blunders.',
  ogType: 'website',
  jsonLd: [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Famous Engineering Disasters & Historic Blunders Explained',
      url: `${SITE}/blunders`,
      description: '100 interactive Spot-the-Fatal-Flaw blueprints of engineering disasters and historic blunders.',
    },
    breadcrumbLd([
      {name: 'Home', path: '/'},
      {name: 'Blunders', path: '/blunders'},
    ]),
  ],
  bodyHtml: `<main><h1>Famous Engineering Disasters &amp; Historic Blunders Explained</h1><p>Spot the exact one-inch mistake that changed history across 100 interactive blueprints.</p><ul>${blunders
    .map(
      (b) =>
        `<li><a href="/blunders/${escapeHtml(b.slug)}">${escapeHtml(b.title)} (${b.year})</a> — ${escapeHtml(b.tagline)}</li>`
    )
    .join('')}</ul></main>`,
});

// /blunders/:slug
for (const b of blunders) {
  pages.push({
    routePath: `/blunders/${b.slug}`,
    title: `${b.title} (${b.year}): The Fatal Flaw Explained | DateGlimpse`,
    description: `${b.tagline} Inspect the interactive blueprint and spot the fatal flaw on DateGlimpse.`,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: `${b.title} (${b.year}): The Fatal Flaw Explained`,
        description: b.tagline,
        url: `${SITE}/blunders/${b.slug}`,
        image: OG_IMAGE,
        publisher: {'@type': 'Organization', name: 'DateGlimpse', url: SITE},
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: `What was the fatal flaw in ${b.title}?`,
            acceptedAnswer: {'@type': 'Answer', text: b.fatalFlawSummary},
          },
          {
            '@type': 'Question',
            name: `What actually happened to ${b.title}?`,
            acceptedAnswer: {'@type': 'Answer', text: b.whatHappened},
          },
          {
            '@type': 'Question',
            name: `What almost happened with ${b.title}?`,
            acceptedAnswer: {'@type': 'Answer', text: b.whatAlmostHappened},
          },
        ],
      },
      breadcrumbLd([
        {name: 'Home', path: '/'},
        {name: 'Blunders', path: '/blunders'},
        {name: b.title, path: `/blunders/${b.slug}`},
      ]),
    ],
    bodyHtml: `<main><article><h1>${escapeHtml(b.title)} (${b.year}): The Fatal Flaw Explained</h1><p>${escapeHtml(b.tagline)}</p><h2>Root Cause</h2><p>${escapeHtml(b.fatalFlawSummary)}</p><h2>What Actually Happened</h2><p>${escapeHtml(b.whatHappened)}</p><h2>What Almost Happened</h2><p>${escapeHtml(b.whatAlmostHappened)}</p><p><a href="/on-this-day/${dateKeyToSlug(b.dateKey)}">Watch ${escapeHtml(b.displayDate)} in History</a></p></article></main>`,
  });
}

for (const page of pages) {
  renderPage(page);
}

console.log(`[PRERENDER] Generated ${pages.length} static SEO HTML pages with JSON-LD in dist/`);

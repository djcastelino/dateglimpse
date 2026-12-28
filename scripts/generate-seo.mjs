import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dataDir = path.join(rootDir, 'src', 'data');
const publicDir = path.join(rootDir, 'public');
const SITE = 'https://dateglimpse.com';
const TODAY = new Date().toISOString().slice(0, 10);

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

function dateKeyToSlug(dk) {
  const [mm, dd] = dk.split('-').map(Number);
  return `${MONTH_SLUGS[mm - 1]}-${dd}`;
}

function dateKeyToReadable(dk) {
  const [mm, dd] = dk.split('-').map(Number);
  return `${MONTH_NAMES[mm - 1]} ${dd}`;
}

const objects = readJson('objects.json');
const dispatches = readJson('dispatches.json');
const races = readJson('races.json');
const blunders = readJson('blunders.json');
const catalogRaw = fs.existsSync(path.join(dataDir, 'catalog-snapshot.json'))
  ? readJson('catalog-snapshot.json')
  : {};
const catalog = { '12-19': HANDCRAFTED_12_19, ...catalogRaw };

// Build all 366 calendar keys in order (incl. Feb 29)
const allDateKeys = [];
for (let m = 0; m < 12; m++) {
  for (let d = 1; d <= DAYS_IN_MONTH[m]; d++) {
    allDateKeys.push(`${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
}

// 1. Lightweight crosslinks index so the homepage doesn't bundle 4 giant room JSONs
const byDate = {};
function pushDateLink(item) {
  if (!byDate[item.dateKey]) byDate[item.dateKey] = [];
  byDate[item.dateKey].push(item);
}

for (const obj of objects) {
  for (const step of obj.dominoes) {
    pushDateLink({
      id: `obj-${obj.slug}-${step.step}`,
      room: 'objects',
      roomLabel: 'Object Dominoes',
      title: `${obj.name}: ${step.headline}`,
      subtitle: `Step ${step.step} of 5 · ${step.year} · ${step.impactTag}`,
      href: `/objects/${obj.slug}`,
      dateKey: step.dateKey,
    });
  }
}
for (const d of dispatches) {
  pushDateLink({
    id: `disp-${d.slug}`,
    room: 'dispatches',
    roomLabel: 'Live Dispatches',
    title: d.title,
    subtitle: `${d.channelLabel} · ${d.displayDate}`,
    href: `/dispatches/${d.slug}`,
    dateKey: d.dateKey,
  });
}
for (const r of races) {
  for (const dk of r.relatedDateKeys) {
    pushDateLink({
      id: `race-${r.slug}-${dk}`,
      room: 'races',
      roomLabel: 'Rise & Fall Races',
      title: r.title,
      subtitle: r.subtitle,
      href: `/races/${r.slug}`,
      dateKey: dk,
    });
  }
}
for (const b of blunders) {
  pushDateLink({
    id: `blund-${b.slug}`,
    room: 'blunders',
    roomLabel: 'Near-Misses & Flops',
    title: b.title,
    subtitle: `Spot the Fatal Flaw · ${b.displayDate}`,
    href: `/blunders/${b.slug}`,
    dateKey: b.dateKey,
  });
}

const crosslinksIndex = {
  counts: {
    objects: objects.length,
    dispatches: dispatches.length,
    races: races.length,
    blunders: blunders.length,
  },
  byDate,
  fallback: {
    objects: objects.slice(0, 16).map((obj) => ({
      id: `pair-obj-${obj.slug}`,
      room: 'objects',
      roomLabel: 'Object Dominoes',
      title: `${obj.name}: 5-Step Story`,
      subtitle: obj.tagline,
      href: `/objects/${obj.slug}`,
      dateKey: obj.dominoes[0]?.dateKey ?? '01-01',
    })),
    dispatches: dispatches.slice(0, 16).map((d) => ({
      id: `pair-disp-${d.slug}`,
      room: 'dispatches',
      roomLabel: 'Live Dispatches',
      title: d.title,
      subtitle: `${d.channelLabel} · ${d.displayDate}`,
      href: `/dispatches/${d.slug}`,
      dateKey: d.dateKey,
    })),
    races: races.slice(0, 16).map((r) => ({
      id: `pair-race-${r.slug}`,
      room: 'races',
      roomLabel: 'Rise & Fall Races',
      title: r.title,
      subtitle: r.subtitle,
      href: `/races/${r.slug}`,
      dateKey: r.relatedDateKeys[0] ?? '01-01',
    })),
    blunders: blunders.slice(0, 16).map((b) => ({
      id: `pair-blund-${b.slug}`,
      room: 'blunders',
      roomLabel: 'Near-Misses & Flops',
      title: b.title,
      subtitle: `Spot the Fatal Flaw · ${b.displayDate}`,
      href: `/blunders/${b.slug}`,
      dateKey: b.dateKey,
    })),
  },
};

fs.writeFileSync(
  path.join(dataDir, 'crosslinks-index.json'),
  JSON.stringify(crosslinksIndex),
  'utf-8'
);

// 2. Sitemap (772 URLs: 6 hubs + 400 room pages + 366 /on-this-day pages)
const CAPSULE_FEATURED_DATES = [
  '1969-07-20',
  '1989-11-09',
  '1991-08-06',
  '1928-09-28',
  '2007-06-29',
];

const staticRoutes = [
  { loc: '/', priority: '1.0', changefreq: 'daily' },
  { loc: '/capsule', priority: '0.95', changefreq: 'weekly' },
  ...CAPSULE_FEATURED_DATES.map((iso) => ({
    loc: `/capsule/${iso}`,
    priority: '0.85',
    changefreq: 'monthly',
  })),
  { loc: '/daily', priority: '0.9', changefreq: 'daily' },
  { loc: '/objects', priority: '0.9', changefreq: 'weekly' },
  { loc: '/dispatches', priority: '0.9', changefreq: 'weekly' },
  { loc: '/races', priority: '0.9', changefreq: 'weekly' },
  { loc: '/blunders', priority: '0.9', changefreq: 'weekly' },
  ...allDateKeys.map((dk) => ({
    loc: `/on-this-day/${dateKeyToSlug(dk)}`,
    priority: '0.85',
    changefreq: 'yearly',
  })),
  ...objects.map((o) => ({ loc: `/objects/${o.slug}`, priority: '0.8', changefreq: 'monthly' })),
  ...dispatches.map((d) => ({ loc: `/dispatches/${d.slug}`, priority: '0.8', changefreq: 'monthly' })),
  ...races.map((r) => ({ loc: `/races/${r.slug}`, priority: '0.8', changefreq: 'monthly' })),
  ...blunders.map((b) => ({ loc: `/blunders/${b.slug}`, priority: '0.8', changefreq: 'monthly' })),
];

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticRoutes
  .map(
    (r) => `  <url>
    <loc>${SITE}${r.loc}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;

const robotsTxt = `User-agent: *
Allow: /

Sitemap: ${SITE}/sitemap.xml
`;

const onThisDayLines = allDateKeys.map((dk) => {
  const entry = catalog[dk];
  const readable = dateKeyToReadable(dk);
  const slug = dateKeyToSlug(dk);
  if (entry) {
    return `- [${readable}: ${entry.title} (${entry.year})](${SITE}/on-this-day/${slug})`;
  }
  return `- [${readable} in History](${SITE}/on-this-day/${slug})`;
});

const llmsTxt = `# DateGlimpse

> Ad-free, no-login, no-paywall interactive History & Timeline Playground covering all 366 calendar days (including Feb 29), 100 microhistory domino chains, 100 primary-source dispatches, 100 animated historical data races, and 100 interactive engineering blunder diagrams.

## Core Archive
- [Today & 366-Day Calendar](${SITE}/): Daily under-60-second vertical story videos and curated Wikipedia historical events for every date of the year.
- [Live Video Catalog JSON](https://videos.dateglimpse.com/catalog.json): Structured metadata for 365 daily vertical MP4 stories (+ handcrafted Dec 19).
- [Daily 60-Second Challenge](${SITE}/daily): Rotating Mon-Sun quiz across all four interactive rooms with local streak tracking.
- [Date Time Capsule](${SITE}/capsule): Enter any date since 1800 to unlock day of week, moon phase, historic headlines, NASA POWER weather, books published that year, and curated public-domain era audio.

## On This Day 366-Day Video Archive
${onThisDayLines.join('\n')}

## 1. Object Dominoes (100 Microhistory & Butterfly Effects)
${objects.map((o) => `- [${o.name}](${SITE}/objects/${o.slug}): ${o.tagline}`).join('\n')}

## 2. Live Dispatches (100 Primary-Source Inbox Replays)
${dispatches.map((d) => `- [${d.title} (${d.displayDate})](${SITE}/dispatches/${d.slug}): ${d.summary}`).join('\n')}

## 3. Rise & Fall Races (100 Interactive Historical Data Races)
${races.map((r) => `- [${r.title}](${SITE}/races/${r.slug}): ${r.subtitle}`).join('\n')}

## 4. Near-Misses & Flops (100 Spot the Fatal Flaw Cases)
${blunders.map((b) => `- [${b.title} (${b.year})](${SITE}/blunders/${b.slug}): ${b.tagline}`).join('\n')}

## About
- Cost: 100% free, zero ads, zero logins, zero trackers (privacy-first analytics only).
- Offline: Progressive Web App (PWA) with static JSON datasets and Web Audio SFX.
- Sister project: [Glancepedia](https://glancepedia.com)
`;

fs.mkdirSync(publicDir, { recursive: true });
fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapXml, 'utf-8');
fs.writeFileSync(path.join(publicDir, 'robots.txt'), robotsTxt, 'utf-8');
fs.writeFileSync(path.join(publicDir, 'llms.txt'), llmsTxt, 'utf-8');

console.log(
  `[SEO] Generated sitemap.xml (${staticRoutes.length} URLs), robots.txt, llms.txt, and crosslinks-index.json`
);

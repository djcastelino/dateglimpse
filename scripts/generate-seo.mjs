import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dataDir = path.join(rootDir, 'src', 'data');
const publicDir = path.join(rootDir, 'public');
const SITE = 'https://dateglimpse.com';
const TODAY = new Date().toISOString().slice(0, 10);

function readJson(filename) {
  const fullPath = path.join(dataDir, filename);
  return JSON.parse(fs.readFileSync(fullPath, 'utf-8'));
}

const objects = readJson('objects.json');
const dispatches = readJson('dispatches.json');
const races = readJson('races.json');
const blunders = readJson('blunders.json');

const staticRoutes = [
  { loc: '/', priority: '1.0', changefreq: 'daily' },
  { loc: '/daily', priority: '0.9', changefreq: 'daily' },
  { loc: '/objects', priority: '0.9', changefreq: 'weekly' },
  { loc: '/dispatches', priority: '0.9', changefreq: 'weekly' },
  { loc: '/races', priority: '0.9', changefreq: 'weekly' },
  { loc: '/blunders', priority: '0.9', changefreq: 'weekly' },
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

const llmsTxt = `# DateGlimpse

> Ad-free, no-login, no-paywall interactive History & Timeline Playground covering all 366 calendar days (including Feb 29), microhistory domino chains, primary-source dispatches, animated historical data races, and interactive engineering blunder diagrams.

## Core Archive
- [Today & 366-Day Calendar](${SITE}/): Daily under-60-second vertical story videos and curated Wikipedia historical events for every date of the year (\`/?date=MM-DD\`).
- [Live Video Catalog JSON](https://videos.dateglimpse.com/catalog.json): Structured metadata for 365 daily vertical MP4 stories (+ handcrafted Dec 19).
- [Daily 60-Second Challenge](${SITE}/daily): Rotating Mon-Sun quiz across all four interactive rooms with local streak tracking.

## 1. Object Dominoes (Microhistory & Butterfly Effects)
${objects.map((o) => `- [${o.name}](${SITE}/objects/${o.slug}): ${o.tagline}`).join('\n')}

## 2. Live Dispatches (Primary-Source Inbox Replay)
${dispatches.map((d) => `- [${d.title} (${d.displayDate})](${SITE}/dispatches/${d.slug}): ${d.summary}`).join('\n')}

## 3. Rise & Fall Races (Interactive Historical Data Races)
${races.map((r) => `- [${r.title}](${SITE}/races/${r.slug}): ${r.subtitle}`).join('\n')}

## 4. Near-Misses & Flops (Spot the Fatal Flaw Museum)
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
  `[SEO] Generated sitemap.xml (${staticRoutes.length} URLs), robots.txt, and llms.txt`
);

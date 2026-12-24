import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dataDir = path.join(rootDir, 'src', 'data');
const distDir = path.join(rootDir, 'dist');
const SITE = 'https://dateglimpse.com';
const OG_IMAGE = `${SITE}/og-card.png`;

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

// Home (/)
pages.push({
  routePath: '/',
  title: 'DateGlimpse — Interactive History & Timeline Playground',
  description:
    'Ad-free daily history stories across 366 days, plus Object Dominoes, Live Dispatches, Rise & Fall Races, Near-Misses & Flops, and a 60-second Daily Challenge.',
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
  bodyHtml: `<main><h1>DateGlimpse — Interactive History &amp; Timeline Playground</h1><p>Ad-free daily stories in under 60 seconds across all 366 calendar days (including Feb 29), plus four interactive rooms.</p><nav><ul><li><a href="/objects">Object Dominoes</a></li><li><a href="/dispatches">Live Dispatches</a></li><li><a href="/races">Rise &amp; Fall Races</a></li><li><a href="/blunders">Near-Misses &amp; Flops</a></li><li><a href="/daily">Daily 60-Second Challenge</a></li></ul></nav></main>`,
});

// /daily
pages.push({
  routePath: '/daily',
  title: 'Daily 60-Second History Challenge | DateGlimpse',
  description:
    'Play a fresh 60-second history challenge rotating Mon–Sun across Object Dominoes, Live Dispatches, Rise & Fall Races, and Near-Misses & Flops.',
  ogType: 'website',
  jsonLd: [
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'Daily 60-Second History Challenge',
      url: `${SITE}/daily`,
      description:
        'One rotating 60-second daily history quiz across four interactive rooms with local streak tracking.',
    },
    breadcrumbLd([
      {name: 'Home', path: '/'},
      {name: 'Daily Challenge', path: '/daily'},
    ]),
  ],
  bodyHtml: `<main><article><h1>Daily 60-Second History Challenge</h1><p>One rotating 60-second challenge every day across Object Dominoes (Mon/Fri), Live Dispatches (Tue/Sat), Rise &amp; Fall Races (Wed/Sun), and Near-Misses &amp; Flops (Thu). Zero login, zero ads.</p><p><a href="/">Back to DateGlimpse</a></p></article></main>`,
});

// /objects hub
pages.push({
  routePath: '/objects',
  title: 'Object Dominoes — Everyday Things That Changed History | DateGlimpse',
  description:
    'Tap ordinary objects like Nutmeg, Salt, Glass, and the Shipping Container to tip 5-step historical domino chains linking straight into the 366-day calendar.',
  ogType: 'website',
  jsonLd: [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Object Dominoes',
      url: `${SITE}/objects`,
      description: 'Microhistory & butterfly-effect domino chains for everyday objects.',
    },
    breadcrumbLd([
      {name: 'Home', path: '/'},
      {name: 'Object Dominoes', path: '/objects'},
    ]),
  ],
  bodyHtml: `<main><h1>Everyday Object Dominoes</h1><p>How ordinary things quietly rewrote global history.</p><ul>${objects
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
    title: `${o.name} — Object Dominoes | DateGlimpse`,
    description: `${o.tagline} Tip the 5-step historical domino chain from ${o.era} on DateGlimpse.`,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: `${o.name}: ${o.tagline}`,
        description: o.summary,
        url: `${SITE}/objects/${o.slug}`,
        image: OG_IMAGE,
        publisher: {'@type': 'Organization', name: 'DateGlimpse', url: SITE},
      },
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: `${o.name} 5-Step Domino Chain`,
        itemListElement: o.dominoes.map((s) => ({
          '@type': 'ListItem',
          position: s.step,
          name: `${s.year}: ${s.headline}`,
          description: s.detail,
        })),
      },
      breadcrumbLd([
        {name: 'Home', path: '/'},
        {name: 'Object Dominoes', path: '/objects'},
        {name: o.name, path: `/objects/${o.slug}`},
      ]),
    ],
    bodyHtml: `<main><article><h1>${escapeHtml(o.name)} — Object Dominoes</h1><p>${escapeHtml(o.summary)}</p><ol>${o.dominoes
      .map(
        (s) =>
          `<li><h2>${s.year} · ${escapeHtml(s.headline)}</h2><p>${escapeHtml(s.detail)}</p><a href="/?date=${escapeHtml(s.dateKey)}">Watch ${escapeHtml(s.displayDate)} on DateGlimpse</a></li>`
      )
      .join('')}</ol><p><a href="/objects">All Object Dominoes</a></p></article></main>`,
  });
}

// /dispatches hub
pages.push({
  routePath: '/dispatches',
  title: 'Live Dispatches — Primary-Source Archive Replays | DateGlimpse',
  description:
    'Replay authentic public-domain archives—Titanic wireless logs, Apollo 11 landing transcript, Pliny on Vesuvius, and the Zimmermann Telegram.',
  ogType: 'website',
  jsonLd: [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Live Dispatches',
      url: `${SITE}/dispatches`,
      description: 'Verbatim public-domain historical transcripts replayed line by line.',
    },
    breadcrumbLd([
      {name: 'Home', path: '/'},
      {name: 'Live Dispatches', path: '/dispatches'},
    ]),
  ],
  bodyHtml: `<main><h1>Live Dispatches</h1><p>Primary-source historical transcripts replayed line by line.</p><ul>${dispatches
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
    title: `${d.title} (${d.displayDate}) — Live Dispatches | DateGlimpse`,
    description: `${d.summary} Replay verbatim public-domain messages with hidden context and a 9:16 telegram share card.`,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: d.title,
        description: d.summary,
        url: `${SITE}/dispatches/${d.slug}`,
        image: OG_IMAGE,
        publisher: {'@type': 'Organization', name: 'DateGlimpse', url: SITE},
      },
      breadcrumbLd([
        {name: 'Home', path: '/'},
        {name: 'Live Dispatches', path: '/dispatches'},
        {name: d.title, path: `/dispatches/${d.slug}`},
      ]),
    ],
    bodyHtml: `<main><article><h1>${escapeHtml(d.title)} (${escapeHtml(d.displayDate)})</h1><p>${escapeHtml(d.summary)}</p><ol>${d.messages
      .map(
        (m) =>
          `<li><strong>${escapeHtml(m.timestamp)} · ${escapeHtml(m.sender)}:</strong> ${escapeHtml(m.text)} <em>(${escapeHtml(m.hiddenContext)})</em></li>`
      )
      .join('')}</ol><p>Source: ${escapeHtml(d.sourceCredit)}</p><p><a href="/?date=${escapeHtml(d.dateKey)}">Open ${escapeHtml(d.displayDate)} on Calendar</a></p></article></main>`,
  });
}

// /races hub
pages.push({
  routePath: '/races',
  title: 'Rise & Fall Races — Animated Historical Data | DateGlimpse',
  description:
    'Playable 60fps historical bar-chart races: Largest Cities, Tallest Structures, Fastest Travel Speeds, and Largest Empires.',
  ogType: 'website',
  jsonLd: [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Rise & Fall Races',
      url: `${SITE}/races`,
      description: 'Interactive scrubbable historical bar-chart races across millennia.',
    },
    breadcrumbLd([
      {name: 'Home', path: '/'},
      {name: 'Rise & Fall Races', path: '/races'},
    ]),
  ],
  bodyHtml: `<main><h1>Rise &amp; Fall Races</h1><p>Scrub across centuries and tap any bar to see why it surged or collapsed.</p><ul>${races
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
    title: `${r.title} — Rise & Fall Races | DateGlimpse`,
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
        {name: 'Rise & Fall Races', path: '/races'},
        {name: r.title, path: `/races/${r.slug}`},
      ]),
    ],
    bodyHtml: `<main><article><h1>${escapeHtml(r.title)}</h1><p>${escapeHtml(r.subtitle)} (${formatYear(r.startYear)}–${formatYear(r.endYear)}, ${escapeHtml(r.unit)})</p><ul>${r.frames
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
  title: 'Near-Misses & Flops — Spot the Fatal Flaw | DateGlimpse',
  description:
    'Interactive SVG blueprints of Mars Climate Orbiter, Submarine B-59, Warship Vasa, and Kodak’s buried 1975 digital camera.',
  ogType: 'website',
  jsonLd: [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Near-Misses & Flops',
      url: `${SITE}/blunders`,
      description: 'Interactive Spot the Fatal Flaw museum of engineering blunders and near-misses.',
    },
    breadcrumbLd([
      {name: 'Home', path: '/'},
      {name: 'Near-Misses & Flops', path: '/blunders'},
    ]),
  ],
  bodyHtml: `<main><h1>Near-Misses &amp; Flops</h1><p>Spot the exact one-inch mistake that doomed history.</p><ul>${blunders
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
    title: `${b.title} (${b.year}) — Near-Misses & Flops | DateGlimpse`,
    description: `${b.tagline} Inspect the interactive blueprint and spot the fatal flaw on DateGlimpse.`,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: `${b.title} (${b.year})`,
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
        {name: 'Near-Misses & Flops', path: '/blunders'},
        {name: b.title, path: `/blunders/${b.slug}`},
      ]),
    ],
    bodyHtml: `<main><article><h1>${escapeHtml(b.title)} (${b.year})</h1><p>${escapeHtml(b.tagline)}</p><h2>Root Cause</h2><p>${escapeHtml(b.fatalFlawSummary)}</p><h2>What Actually Happened</h2><p>${escapeHtml(b.whatHappened)}</p><h2>What Almost Happened</h2><p>${escapeHtml(b.whatAlmostHappened)}</p><p><a href="/?date=${escapeHtml(b.dateKey)}">Watch ${escapeHtml(b.displayDate)} on Calendar</a></p></article></main>`,
  });
}

for (const page of pages) {
  renderPage(page);
}

console.log(`[PRERENDER] Generated ${pages.length} static SEO HTML pages with JSON-LD in dist/`);

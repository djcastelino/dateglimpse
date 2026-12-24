import {BLUNDERS, DISPATCHES, OBJECTS, RACES} from '../data/crosslinks';
import {AppRoute} from '../types/playground';

const SITE = 'https://dateglimpse.com';

interface SeoMeta {
  title: string;
  description: string;
  canonical: string;
}

export function resolveRouteSeo(route: AppRoute): SeoMeta {
  if (route.room === 'objects') {
    if (route.slug) {
      const obj = OBJECTS.find((o) => o.slug === route.slug);
      if (obj) {
        return {
          title: `${obj.name} — Object Dominoes | DateGlimpse`,
          description: `${obj.tagline} Tip the 5-step historical domino chain from ${obj.era} on DateGlimpse.`,
          canonical: `${SITE}/objects/${obj.slug}`,
        };
      }
    }
    return {
      title: 'Object Dominoes — Everyday Things That Changed History | DateGlimpse',
      description: 'Tap ordinary objects like Nutmeg, Salt, Glass, and the Shipping Container to tip 5-step historical domino chains linking straight into the 366-day calendar.',
      canonical: `${SITE}/objects`,
    };
  }

  if (route.room === 'dispatches') {
    if (route.slug) {
      const d = DISPATCHES.find((item) => item.slug === route.slug);
      if (d) {
        return {
          title: `${d.title} (${d.displayDate}) — Live Dispatches | DateGlimpse`,
          description: `${d.summary} Replay verbatim public-domain messages with hidden context and a 9:16 telegram share card.`,
          canonical: `${SITE}/dispatches/${d.slug}`,
        };
      }
    }
    return {
      title: 'Live Dispatches — Primary-Source Archive Replays | DateGlimpse',
      description: 'Replay authentic public-domain archives—Titanic wireless logs, Apollo 11 landing transcript, Pliny on Vesuvius, and the Zimmermann Telegram.',
      canonical: `${SITE}/dispatches`,
    };
  }

  if (route.room === 'races') {
    if (route.slug) {
      const r = RACES.find((item) => item.slug === route.slug);
      if (r) {
        return {
          title: `${r.title} — Rise & Fall Races | DateGlimpse`,
          description: `${r.subtitle} Scrub the interactive 60fps chart and tap any bar to see why it surged or collapsed.`,
          canonical: `${SITE}/races/${r.slug}`,
        };
      }
    }
    return {
      title: 'Rise & Fall Races — Animated Historical Data | DateGlimpse',
      description: 'Playable 60fps historical bar-chart races: Largest Cities, Tallest Structures, Fastest Travel Speeds, and Largest Empires.',
      canonical: `${SITE}/races`,
    };
  }

  if (route.room === 'blunders') {
    if (route.slug) {
      const b = BLUNDERS.find((item) => item.slug === route.slug);
      if (b) {
        return {
          title: `${b.title} (${b.year}) — Near-Misses & Flops | DateGlimpse`,
          description: `${b.tagline} Inspect the interactive blueprint and spot the fatal flaw on DateGlimpse.`,
          canonical: `${SITE}/blunders/${b.slug}`,
        };
      }
    }
    return {
      title: 'Near-Misses & Flops — Spot the Fatal Flaw | DateGlimpse',
      description: 'Interactive SVG blueprints of Mars Climate Orbiter, Submarine B-59, Warship Vasa, and Kodak’s buried 1975 digital camera.',
      canonical: `${SITE}/blunders`,
    };
  }

  if (route.room === 'daily') {
    return {
      title: 'Daily 60-Second History Challenge | DateGlimpse',
      description: 'Play a fresh 60-second history challenge rotating Mon–Sun across Object Dominoes, Live Dispatches, Rise & Fall Races, and Near-Misses & Flops.',
      canonical: `${SITE}/daily`,
    };
  }

  return {
    title: 'DateGlimpse — Interactive History & Timeline Playground',
    description: 'Ad-free daily history stories across 366 days, plus Object Dominoes, Live Dispatches, Rise & Fall Races, Near-Misses & Flops, and a 60-second Daily Challenge.',
    canonical: `${SITE}/`,
  };
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function syncRouteSeo(route: AppRoute): void {
  if (typeof document === 'undefined') return;
  const meta = resolveRouteSeo(route);
  document.title = meta.title;

  setMetaTag('name', 'description', meta.description);
  setMetaTag('property', 'og:title', meta.title);
  setMetaTag('property', 'og:description', meta.description);
  setMetaTag('property', 'og:url', meta.canonical);
  setMetaTag('name', 'twitter:title', meta.title);
  setMetaTag('name', 'twitter:description', meta.description);

  let canonicalEl = document.head.querySelector('link[rel="canonical"]');
  if (!canonicalEl) {
    canonicalEl = document.createElement('link');
    canonicalEl.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalEl);
  }
  canonicalEl.setAttribute('href', meta.canonical);
}

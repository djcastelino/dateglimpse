import {AppRoute} from '../types/playground';
import {dateKeyToPath, dateKeyToReadable} from './dateSlugs';

export const SITE = 'https://dateglimpse.com';

export interface SeoMeta {
  title: string;
  description: string;
  canonical: string;
}

export function resolveRouteSeo(route: AppRoute): SeoMeta {
  if (route.room === 'capsule') {
    if (route.slug && /^\d{4}-\d{2}-\d{2}$/.test(route.slug)) {
      return {
        title: `Date Time Capsule: ${route.slug} — History, Moon Phase, Weather & Era Audio | DateGlimpse`,
        description: `Open a free magazine-style Time Capsule for ${route.slug}: day of the week, astronomical moon phase, historic headlines, NASA satellite weather, books published that year, and era audio.`,
        canonical: `${SITE}/capsule/${route.slug}`,
      };
    }
    return {
      title: 'Date Time Capsule — Moon Phase, Weather, History & Books for Any Date | DateGlimpse',
      description: 'Enter any birthday, wedding, or historic date since 1800 to unlock its day of week, moon phase, historic headlines, satellite weather, notable books, and public-domain era audio.',
      canonical: `${SITE}/capsule`,
    };
  }

  if (route.room === 'objects') {
    if (route.slug) {
      return {
        title: `History of ${route.slug.replace(/-/g, ' ')}: 5 Turning Points | DateGlimpse`,
        description: 'Tap through a 5-step interactive historical domino chain linking straight into the 366-day calendar.',
        canonical: `${SITE}/objects/${route.slug}`,
      };
    }
    return {
      title: 'How Everyday Objects Changed History (100 Interactive Timelines) | DateGlimpse',
      description: 'Explore 100 everyday objects—from Nutmeg and Glass to Eyeglasses and GPS—with interactive 5-step domino timelines linking into the 366-day calendar.',
      canonical: `${SITE}/objects`,
    };
  }

  if (route.room === 'dispatches') {
    if (route.slug) {
      return {
        title: 'Primary-Source History Transcript & Context | DateGlimpse',
        description: 'Replay authentic public-domain telegrams, radio logs, letters, and secret ciphers line by line.',
        canonical: `${SITE}/dispatches/${route.slug}`,
      };
    }
    return {
      title: 'Primary-Source History Transcripts & Secret Ciphers (100 Archives) | DateGlimpse',
      description: 'Replay 100 authentic public-domain archives—Titanic wireless logs, Apollo 11, Miracle on the Hudson, and cracked wartime ciphers—with hidden context.',
      canonical: `${SITE}/dispatches`,
    };
  }

  if (route.room === 'races') {
    if (route.slug) {
      return {
        title: 'Interactive Historical Data Race Chart | DateGlimpse',
        description: 'Scrub through decades and tap any bar to see why empires, cities, records, and technologies surged or collapsed.',
        canonical: `${SITE}/races/${route.slug}`,
      };
    }
    return {
      title: 'Interactive Historical Data Charts & Timeline Races (100 Charts) | DateGlimpse',
      description: 'Play and scrub 100 smooth animated historical bar-chart races: Largest Cities, Fastest Trains, Tallest Structures, and Best-Selling Consoles.',
      canonical: `${SITE}/races`,
    };
  }

  if (route.room === 'blunders') {
    if (route.slug) {
      return {
        title: 'Famous Disaster or Historic Blunder Explained | DateGlimpse',
        description: 'Inspect the interactive blueprint and spot the exact fatal flaw that changed history.',
        canonical: `${SITE}/blunders/${route.slug}`,
      };
    }
    return {
      title: 'Famous Engineering Disasters & Historic Blunders Explained (100 Cases) | DateGlimpse',
      description: 'Interactive Spot-the-Fatal-Flaw museum covering 100 real engineering failures, software bugs, near-misses, and billion-dollar business blunders.',
      canonical: `${SITE}/blunders`,
    };
  }

  if (route.room === 'daily') {
    return {
      title: 'Daily 60-Second History Quiz & Trivia Challenge | DateGlimpse',
      description: 'Play a fresh 60-second history challenge rotating Mon–Sun across Object Dominoes, Primary-Source Dispatches, Data Races, and Engineering Blunders.',
      canonical: `${SITE}/daily`,
    };
  }

  if (route.room === 'today' && route.slug) {
    const readable = dateKeyToReadable(route.slug);
    return {
      title: `On This Day ${readable} in History | DateGlimpse`,
      description: `What happened on ${readable} in history? Watch our under-60-second vertical story, browse archival photos, and explore linked interactive timelines.`,
      canonical: `${SITE}${dateKeyToPath(route.slug)}`,
    };
  }

  return {
    title: 'DateGlimpse — On This Day in History Videos & Interactive Timelines',
    description: 'Ad-free daily history videos across all 366 calendar days, plus 400 interactive Object Dominoes, Primary-Source Dispatches, Data Races, and Blunder blueprints.',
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

export function syncPageSeo(meta: SeoMeta): void {
  if (typeof document === 'undefined') return;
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

export function syncRouteSeo(route: AppRoute): void {
  syncPageSeo(resolveRouteSeo(route));
}

import objectsData from './objects.json';
import dispatchesData from './dispatches.json';
import racesData from './races.json';
import blundersData from './blunders.json';
import {
  BlunderCase,
  CrossLinkItem,
  HistoricalRace,
  LiveDispatch,
  ObjectDominoStory,
} from '../types/playground';

export const OBJECTS = objectsData as ObjectDominoStory[];
export const DISPATCHES = dispatchesData as LiveDispatch[];
export const RACES = racesData as HistoricalRace[];
export const BLUNDERS = blundersData as BlunderCase[];

const crossLinkMap = new Map<string, CrossLinkItem[]>();

function registerLink(item: CrossLinkItem): void {
  const existing = crossLinkMap.get(item.dateKey) ?? [];
  existing.push(item);
  crossLinkMap.set(item.dateKey, existing);
}

for (const obj of OBJECTS) {
  for (const step of obj.dominoes) {
    registerLink({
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

for (const d of DISPATCHES) {
  registerLink({
    id: `disp-${d.slug}`,
    room: 'dispatches',
    roomLabel: 'Live Dispatches',
    title: d.title,
    subtitle: `${d.channelLabel} · ${d.displayDate}`,
    href: `/dispatches/${d.slug}`,
    dateKey: d.dateKey,
  });
}

for (const r of RACES) {
  for (const dk of r.relatedDateKeys) {
    registerLink({
      id: `race-${r.slug}-${dk}`,
      room: 'races',
      roomLabel: 'Rise & Fall Races',
      title: r.title,
      subtitle: `${r.subtitle}`,
      href: `/races/${r.slug}`,
      dateKey: dk,
    });
  }
}

for (const b of BLUNDERS) {
  registerLink({
    id: `blund-${b.slug}`,
    room: 'blunders',
    roomLabel: 'Near-Misses & Flops',
    title: b.title,
    subtitle: `Spot the Fatal Flaw · ${b.displayDate}`,
    href: `/blunders/${b.slug}`,
    dateKey: b.dateKey,
  });
}

export function getCrossLinksForDate(dateKey: string): CrossLinkItem[] {
  return crossLinkMap.get(dateKey) ?? [];
}

function hashDateKey(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Guarantees every single day of the 366-day calendar displays connected interactive rooms:
 * exact historical date matches first, or deterministic curated picks when no direct match exists.
 */
export function getRelatedRoomsForDate(dateKey: string): {
  items: CrossLinkItem[];
  hasDirectMatch: boolean;
} {
  const direct = crossLinkMap.get(dateKey) ?? [];
  if (direct.length > 0) {
    return {items: direct, hasDirectMatch: true};
  }

  const h = hashDateKey(dateKey);
  const obj = OBJECTS[h % OBJECTS.length];
  const race = RACES[(h + 7) % RACES.length];

  const useDispatch = h % 2 === 0;
  const third: CrossLinkItem = useDispatch
    ? (() => {
        const d = DISPATCHES[(h + 13) % DISPATCHES.length];
        return {
          id: `pair-disp-${d.slug}`,
          room: 'dispatches',
          roomLabel: 'Live Dispatches',
          title: d.title,
          subtitle: `${d.channelLabel} · ${d.displayDate}`,
          href: `/dispatches/${d.slug}`,
          dateKey: d.dateKey,
        };
      })()
    : (() => {
        const b = BLUNDERS[(h + 13) % BLUNDERS.length];
        return {
          id: `pair-blund-${b.slug}`,
          room: 'blunders',
          roomLabel: 'Near-Misses & Flops',
          title: b.title,
          subtitle: `Spot the Fatal Flaw · ${b.displayDate}`,
          href: `/blunders/${b.slug}`,
          dateKey: b.dateKey,
        };
      })();

  return {
    hasDirectMatch: false,
    items: [
      {
        id: `pair-obj-${obj.slug}`,
        room: 'objects',
        roomLabel: 'Object Dominoes',
        title: `${obj.name}: 5-Step Story`,
        subtitle: obj.tagline,
        href: `/objects/${obj.slug}`,
        dateKey: obj.dominoes[0]?.dateKey ?? dateKey,
      },
      third,
      {
        id: `pair-race-${race.slug}`,
        room: 'races',
        roomLabel: 'Rise & Fall Races',
        title: race.title,
        subtitle: race.subtitle,
        href: `/races/${race.slug}`,
        dateKey: race.relatedDateKeys[0] ?? dateKey,
      },
    ],
  };
}

export const ALL_CROSS_LINKED_DATES = new Set(crossLinkMap.keys());

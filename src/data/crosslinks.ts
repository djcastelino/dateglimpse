import crosslinksData from './crosslinks-index.json';
import {CrossLinkItem} from '../types/playground';

interface CrosslinksIndex {
  counts: {
    objects: number;
    dispatches: number;
    races: number;
    blunders: number;
  };
  byDate: Record<string, CrossLinkItem[]>;
  fallback: {
    objects: CrossLinkItem[];
    dispatches: CrossLinkItem[];
    races: CrossLinkItem[];
    blunders: CrossLinkItem[];
  };
}

const INDEX = crosslinksData as CrosslinksIndex;

export const ROOM_COUNTS = INDEX.counts;

export function getCrossLinksForDate(dateKey: string): CrossLinkItem[] {
  return INDEX.byDate[dateKey] ?? [];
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
 * Guarantees every single day of the 366-day calendar displays connected interactive rooms
 * without pulling all 4 full room JSON datasets into the initial homepage bundle.
 */
export function getRelatedRoomsForDate(dateKey: string): {
  items: CrossLinkItem[];
  hasDirectMatch: boolean;
} {
  const direct = INDEX.byDate[dateKey] ?? [];
  if (direct.length > 0) {
    return {items: direct, hasDirectMatch: true};
  }

  const h = hashDateKey(dateKey);
  const obj = INDEX.fallback.objects[h % INDEX.fallback.objects.length];
  const race = INDEX.fallback.races[(h + 7) % INDEX.fallback.races.length];
  const third =
    h % 2 === 0
      ? INDEX.fallback.dispatches[(h + 13) % INDEX.fallback.dispatches.length]
      : INDEX.fallback.blunders[(h + 13) % INDEX.fallback.blunders.length];

  return {
    hasDirectMatch: false,
    items: [obj, third, race].filter(Boolean),
  };
}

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

export const ALL_CROSS_LINKED_DATES = new Set(crossLinkMap.keys());

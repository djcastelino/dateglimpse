import {useEffect, useState} from 'react';
import {AppRoute, RoomId} from '../types/playground';
import {trackEvent} from './analytics';

const ROOM_TITLES: Record<RoomId, string> = {
  today: 'DateGlimpse — Interactive History & Timeline Playground',
  objects: 'Object Dominoes — Everyday Things That Changed History | DateGlimpse',
  dispatches: 'Live Dispatches — Primary-Source Archive Replays | DateGlimpse',
  races: 'Rise & Fall Races — Animated Historical Data | DateGlimpse',
  blunders: 'Near-Misses & Flops — Spot the Fatal Flaw | DateGlimpse',
  daily: 'Daily 60-Second History Challenge | DateGlimpse',
};

export function parseLocation(pathname: string, search: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const parts = clean.split('/').filter(Boolean);

  if (parts.length === 0) {
    return {room: 'today', slug: null, search};
  }

  const head = parts[0].toLowerCase();
  const slug = parts[1] ? decodeURIComponent(parts[1]) : null;

  if (head === 'objects') return {room: 'objects', slug, search};
  if (head === 'dispatches') return {room: 'dispatches', slug, search};
  if (head === 'races') return {room: 'races', slug, search};
  if (head === 'blunders') return {room: 'blunders', slug, search};
  if (head === 'daily') return {room: 'daily', slug: null, search};

  return {room: 'today', slug: null, search};
}

export function navigate(to: string, options?: {replace?: boolean; preserveScroll?: boolean}): void {
  if (typeof window === 'undefined') return;
  const current = `${window.location.pathname}${window.location.search}`;
  if (current === to && !options?.replace) return;

  if (options?.replace) {
    window.history.replaceState({}, '', to);
  } else {
    window.history.pushState({}, '', to);
  }

  const parsed = parseLocation(window.location.pathname, window.location.search);
  document.title = ROOM_TITLES[parsed.room];
  window.dispatchEvent(new Event('dateglimpse:navigate'));
  trackEvent('route_view', {room: parsed.room, slug: parsed.slug ?? 'index'});

  if (!options?.preserveScroll) {
    window.scrollTo({top: 0, behavior: 'smooth'});
  }
}

export function useRoute(): AppRoute {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window === 'undefined'
      ? {room: 'today', slug: null, search: ''}
      : parseLocation(window.location.pathname, window.location.search)
  );

  useEffect(() => {
    const sync = () => {
      const next = parseLocation(window.location.pathname, window.location.search);
      document.title = ROOM_TITLES[next.room];
      setRoute(next);
    };
    document.title = ROOM_TITLES[route.room];
    window.addEventListener('popstate', sync);
    window.addEventListener('dateglimpse:navigate', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('dateglimpse:navigate', sync);
    };
  }, []);

  return route;
}

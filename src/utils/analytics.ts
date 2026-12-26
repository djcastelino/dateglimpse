declare global {
  interface Window {
    umami?: {
      track: (eventName: string, eventData?: Record<string, string | number | boolean>) => void;
    };
  }
}

let initialized = false;

const DEFAULT_UMAMI_SCRIPT_URL = 'https://stats.192-227-172-231.sslip.io/script.js';
const DEFAULT_UMAMI_WEBSITE_ID = 'aaffc257-b2d0-4637-960c-0a4ea58b84eb';

/**
 * Loads self-hosted Umami privacy-first analytics on live domains.
 * Skips localhost/127.0.0.1 so local development never pollutes production stats.
 */
export function initAnalytics(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1') return;

  const scriptUrl =
    (import.meta.env.VITE_UMAMI_SCRIPT_URL as string | undefined) || DEFAULT_UMAMI_SCRIPT_URL;
  const websiteId =
    (import.meta.env.VITE_UMAMI_WEBSITE_ID as string | undefined) || DEFAULT_UMAMI_WEBSITE_ID;
  if (!scriptUrl || !websiteId) return;

  const existing = document.querySelector(`script[data-website-id="${websiteId}"]`);
  if (existing) return;

  const script = document.createElement('script');
  script.async = true;
  script.defer = true;
  script.src = scriptUrl;
  script.setAttribute('data-website-id', websiteId);
  document.head.appendChild(script);
}

export function trackEvent(
  eventName: string,
  eventData?: Record<string, string | number | boolean>
): void {
  try {
    if (typeof window !== 'undefined' && typeof window.umami?.track === 'function') {
      window.umami.track(eventName, eventData);
    }
  } catch {
    // Ignore analytics failures
  }
}

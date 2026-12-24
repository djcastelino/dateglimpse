declare global {
  interface Window {
    umami?: {
      track: (eventName: string, eventData?: Record<string, string | number | boolean>) => void;
    };
  }
}

let initialized = false;

/**
 * Loads Umami privacy-first analytics only when both env vars are configured.
 * Leaves zero tracking scripts or network calls when unset.
 */
export function initAnalytics(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  const scriptUrl = import.meta.env.VITE_UMAMI_SCRIPT_URL as string | undefined;
  const websiteId = import.meta.env.VITE_UMAMI_WEBSITE_ID as string | undefined;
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

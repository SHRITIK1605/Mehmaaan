/** Opens the cookie choices panel from /consent.js (loaded on public pages). */
export function openCookieSettings() {
  const w = window as Window & { mhCookieSettings?: () => void };
  if (w.mhCookieSettings) w.mhCookieSettings();
}

/** Sends a GA4 event if analytics is loaded; a no-op otherwise. */
export function track(event: string, params: Record<string, string | number> = {}) {
  const w = window as Window & { gtag?: (...args: unknown[]) => void };
  if (w.gtag) w.gtag("event", event, params);
}

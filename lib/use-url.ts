"use client";

/**
 * Update query params without a server round trip. Next's router stays in sync with
 * history.replaceState, so useSearchParams() re-renders with the new values.
 * Reads the current URL at call time, so it needs no hook (and works in SSR fallbacks).
 */
export function replaceParams(update: Record<string, string | null>) {
  const p = new URLSearchParams(window.location.search);
  for (const [k, v] of Object.entries(update)) {
    if (v === null || v === "") p.delete(k);
    else p.set(k, v);
  }
  const qs = p.toString();
  window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
}

export type ParamsLike = { get(name: string): string | null };

/** Static pages are prerendered without a query string; this stands in for it. */
export const NO_PARAMS: ParamsLike = { get: () => null };

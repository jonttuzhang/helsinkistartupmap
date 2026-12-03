/**
 * Keep roles in the Helsinki area, anywhere in Finland, or remote within Europe.
 * A plain "Remote" with no region is NOT kept: it is usually US-only (see DECISIONS.md).
 */
const FINLAND = /\b(helsinki|helsingfors|espoo|esbo|vantaa|vanda|finland|suomi|uusimaa)\b/i;
const EUROPE = /\b(europe|european|emea|eu|eea|nordics?|scandinavia)\b/i;
const REMOTE = /\b(remote|anywhere|distributed)\b/i;

export function isRelevantLocation(locations: string[], isRemote = false): boolean {
  const text = locations.filter(Boolean).join(" | ");
  if (FINLAND.test(text)) return true;
  const remote = isRemote || REMOTE.test(text);
  return remote && EUROPE.test(text);
}

/** Lowercase, strip diacritics (ä → a, ö → o, å → a) and collapse whitespace, for matching. */
export function fold(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function slugify(s: string): string {
  return fold(s)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** "supercell.com" → "https://supercell.com"; empty → null. */
export function normalizeWebsite(web: string | null | undefined): string | null {
  const w = (web ?? "").trim();
  if (!w) return null;
  return /^https?:\/\//i.test(w) ? w : `https://${w}`;
}

/** Hostname without "www." for display, e.g. "https://www.wolt.com/x" → "wolt.com". */
export function displayHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/**
 * Street + number part of an address, folded, for comparing two addresses:
 * "Lapinlahdenkatu 16 (Maria 01)" and "Lapinlahdenkatu 16" give the same key.
 */
export function streetKey(address: string): string {
  const noParens = address.replace(/\([^)]*\)/g, "");
  return fold(noParens.split(",")[0] ?? "");
}

/** Two-letter monogram for a company without a logo: "RELEX Solutions" → "RS", "Wolt" → "WO". */
export function monogram(name: string): string {
  const words = name.replace(/[^\p{L}\p{N} ]/gu, "").split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0]![0]! + words[1]![0]!).toUpperCase();
  return (words[0] ?? "?").slice(0, 2).toUpperCase();
}

/** Stable colour for a monogram tile, picked from a small Helsinki palette. */
export function monogramColor(id: string): string {
  const palette = ["#0B4F8A", "#007A4D", "#4A5A6A", "#8A4B0B", "#6B3E8A", "#0B6E8A", "#8A0B3E"];
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return palette[h % palette.length]!;
}

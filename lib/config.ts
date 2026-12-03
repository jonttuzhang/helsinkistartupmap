/**
 * Runtime configuration. Everything here is safe to expose to the browser
 * (only NEXT_PUBLIC_* values). Server-only secrets are read in the scripts
 * and API routes that need them, never here.
 */

const OPENFREEMAP = "https://tiles.openfreemap.org/styles";

export const config = {
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "https://helsinkistartupmap.fi",
  /** Shown on /about and /privacy for corrections and data requests. Set up this mailbox! */
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "hello@helsinkistartupmap.fi",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  // Liberty is OpenFreeMap's most detailed style; lib/map/style.ts repaints it in our palette,
  // for both themes, so light and dark show the same detail.
  mapStyleLight: process.env.NEXT_PUBLIC_MAP_STYLE_LIGHT ?? `${OPENFREEMAP}/liberty`,
  mapStyleDark: process.env.NEXT_PUBLIC_MAP_STYLE_DARK ?? `${OPENFREEMAP}/liberty`,
  /** Extra attribution HTML for the map, e.g. when switching tile provider. */
  mapAttribution:
    process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ??
    '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>',
} as const;

/** True when the app should read and write Supabase instead of the bundled seed JSON. */
export function isSupabaseConfigured(): boolean {
  return Boolean(config.supabaseUrl && config.supabaseAnonKey);
}

/** Helsinki city centre (Senate Square-ish), the default map centre. */
export const HELSINKI_CENTER: [number, number] = [24.9384, 60.1699];

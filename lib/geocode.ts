/**
 * Geocoding for admin approval (never on submit). Nominatim-compatible API by default.
 * Usage policy: max 1 request/second and a User-Agent that identifies the app.
 */

export type GeocodeResult = { lat: number; lon: number; label: string; inHelsinkiArea: boolean };

/** Rough box around Helsinki, Espoo, Vantaa and Kauniainen. */
export const HELSINKI_AREA = { minLat: 60.05, maxLat: 60.42, minLon: 24.45, maxLon: 25.3 };

export function inHelsinkiArea(lat: number, lon: number): boolean {
  const b = HELSINKI_AREA;
  return lat >= b.minLat && lat <= b.maxLat && lon >= b.minLon && lon <= b.maxLon;
}

export function geocodeUrl(base: string, address: string): string {
  const u = new URL(base);
  u.searchParams.set("q", /finland|suomi/i.test(address) ? address : `${address}, Finland`);
  u.searchParams.set("format", "jsonv2");
  u.searchParams.set("limit", "1");
  u.searchParams.set("countrycodes", "fi");
  return u.toString();
}

/** Parse a Nominatim jsonv2 response. Returns null when nothing usable was found. */
export function parseGeocode(data: unknown): GeocodeResult | null {
  if (!Array.isArray(data) || data.length === 0) return null;
  const first = data[0] as { lat?: string | number; lon?: string | number; display_name?: string };
  const lat = Number(first.lat);
  const lon = Number(first.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  return {
    lat: Math.round(lat * 1e5) / 1e5,
    lon: Math.round(lon * 1e5) / 1e5,
    label: first.display_name ?? "",
    inHelsinkiArea: inHelsinkiArea(lat, lon),
  };
}

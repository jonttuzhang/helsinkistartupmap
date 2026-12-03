import type { Company } from "./types";

/** Project company positions into a W×H box (equirectangular, longitude shrunk for 60°N). */
export function projectDots(companies: Pick<Company, "id" | "lat" | "lon" | "isHub">[], W: number, H: number) {
  const lats = companies.map((c) => c.lat);
  const lons = companies.map((c) => c.lon);
  const [minLat, maxLat, minLon, maxLon] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
  const kx = Math.cos((60.2 * Math.PI) / 180);
  const s = Math.min(W / ((maxLon - minLon) * kx || 1), H / (maxLat - minLat || 1));
  return companies.map((c) => ({ id: c.id, hub: c.isHub, x: (c.lon - minLon) * kx * s, y: H - (c.lat - minLat) * s }));
}

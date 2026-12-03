import type { Company } from "./types";
import { normalizeWebsite, streetKey } from "./text";

/** Shape of seed/companies.json rows. */
export type SeedCompany = {
  id: string;
  name: string;
  sector: string;
  stage: string;
  founded: number | null;
  web: string;
  address: string;
  lat: number;
  lon: number;
  desc: string;
};

/** Hubs whose residents get the "Hub residents" chip (Epicenter is a members club, not a resident hub). */
export const RESIDENT_HUB_IDS = ["maria01", "agrid"] as const;

export function companiesFromSeed(rows: SeedCompany[], logoIds: ReadonlySet<string> = new Set()): Company[] {
  const base: Company[] = rows.map((r) => ({
    id: r.id,
    name: r.name,
    sector: r.sector,
    stage: r.stage,
    founded: r.founded ?? null,
    website: normalizeWebsite(r.web),
    address: r.address,
    lat: r.lat,
    lon: r.lon,
    description: r.desc,
    verified: false,
    isHub: r.sector === "Hub",
    hubId: null,
    logoUrl: logoIds.has(r.id) ? `/logos/${r.id}.png` : null,
  }));
  return assignHubs(base);
}

/** Set hubId on companies whose street address matches a resident hub's address. */
export function assignHubs(companies: Company[]): Company[] {
  const hubs = companies.filter((c) => (RESIDENT_HUB_IDS as readonly string[]).includes(c.id));
  const byKey = new Map(hubs.map((h) => [streetKey(h.address), h.id]));
  return companies.map((c) => {
    if (c.isHub) return { ...c, hubId: null };
    const hubId = byKey.get(streetKey(c.address)) ?? c.hubId ?? null;
    return { ...c, hubId };
  });
}

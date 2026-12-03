import type { Company, StartupEvent } from "./types";
import { fold } from "./text";

export type SortMode = "nearest" | "az" | "newest";

export type Filters = {
  q: string;
  sector: string | null;
  stage: string | null;
  hiring: boolean;
  events: boolean;
  hub: boolean;
  cowork: boolean;
  sort: SortMode;
};

export const DEFAULT_FILTERS: Filters = {
  q: "",
  sector: null,
  stage: null,
  hiring: false,
  events: false,
  hub: false,
  cowork: false,
  // Like a street map: what's around the part of town you're looking at comes first.
  sort: "nearest",
};

export type FilterContext = {
  jobTotals: Record<string, number>;
  /** Company ids with at least one upcoming event. */
  eventCompanyIds: ReadonlySet<string>;
};

export function companyIdsWithEvents(events: StartupEvent[]): Set<string> {
  return new Set(events.flatMap((e) => e.companyIds));
}

/** Search matches name, sector, stage, street address and description words. */
export function matchesQuery(c: Company, q: string): boolean {
  const needle = fold(q);
  if (!needle) return true;
  const hay = fold([c.name, c.sector, c.stage, c.address, c.description].join(" "));
  return needle.split(" ").every((w) => hay.includes(w));
}

export function applyFilters(companies: Company[], f: Filters, ctx: FilterContext): Company[] {
  return companies.filter((c) => {
    if (!matchesQuery(c, f.q)) return false;
    if (f.sector && c.sector !== f.sector) return false;
    if (f.stage && c.stage !== f.stage) return false;
    if (f.hiring && !(ctx.jobTotals[c.id] ?? 0)) return false;
    if (f.events && !ctx.eventCompanyIds.has(c.id)) return false;
    if (f.hub && !c.hubId) return false;
    if (f.cowork && !c.isHub) return false;
    return true;
  });
}

/** Great-circle distance in km. */
export function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function sortCompanies(
  companies: Company[],
  sort: SortMode,
  origin: { lat: number; lon: number } | null,
): Company[] {
  const list = [...companies];
  const byName = (a: Company, b: Company) => a.name.localeCompare(b.name, "en");
  if (sort === "nearest" && origin) {
    return list.sort((a, b) => distanceKm(origin, a) - distanceKm(origin, b) || byName(a, b));
  }
  if (sort === "newest") {
    return list.sort((a, b) => (b.founded ?? -Infinity) - (a.founded ?? -Infinity) || byName(a, b));
  }
  return list.sort(byName);
}

/** Counts shown on the chips. */
export function chipCounts(companies: Company[], ctx: FilterContext) {
  return {
    all: companies.length,
    hiring: companies.filter((c) => (ctx.jobTotals[c.id] ?? 0) > 0).length,
    events: companies.filter((c) => ctx.eventCompanyIds.has(c.id)).length,
    hub: companies.filter((c) => c.hubId).length,
    cowork: companies.filter((c) => c.isHub).length,
  };
}

export function isFiltered(f: Filters): boolean {
  return Boolean(f.q || f.sector || f.stage || f.hiring || f.events || f.hub || f.cowork);
}

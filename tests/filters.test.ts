import { describe, expect, it } from "vitest";
import { loadSeedData } from "@/lib/data/seed";
import {
  applyFilters,
  chipCounts,
  companyIdsWithEvents,
  DEFAULT_FILTERS,
  distanceKm,
  isFiltered,
  matchesQuery,
  sortCompanies,
} from "@/lib/filters";
import { parseMapState, serializeMapState } from "@/lib/url-state";

const data = loadSeedData();
const ctx = { jobTotals: data.jobTotals, eventCompanyIds: companyIdsWithEvents(data.events) };
const run = (patch: Partial<typeof DEFAULT_FILTERS>) => applyFilters(data.companies, { ...DEFAULT_FILTERS, ...patch }, ctx);

describe("filters", () => {
  it("returns everything by default", () => {
    expect(run({})).toHaveLength(54);
    expect(isFiltered(DEFAULT_FILTERS)).toBe(false);
  });

  it("filters by sector and stage", () => {
    expect(run({ sector: "AI" }).every((c) => c.sector === "AI")).toBe(true);
    expect(run({ sector: "AI" }).length).toBeGreaterThan(0);
    expect(run({ stage: "Public" }).map((c) => c.id).sort()).toEqual(["nightingale", "remedy"]);
  });

  it("hiring keeps companies with open roles", () => {
    const hiring = run({ hiring: true });
    expect(hiring.map((c) => c.id)).toContain("supercell");
    expect(hiring.every((c) => (data.jobTotals[c.id] ?? 0) > 0)).toBe(true);
  });

  it("hub residents and co-working", () => {
    expect(run({ hub: true }).map((c) => c.id)).toEqual(["saidot"]);
    expect(run({ cowork: true }).map((c) => c.id).sort()).toEqual(["agrid", "epicenter", "maria01"]);
  });

  it("has events uses event links", () => {
    expect(run({ events: true }).map((c) => c.id)).toContain("maria01");
  });

  it("search matches name, sector and street, ignoring case and diacritics", () => {
    const sc = data.companies.find((c) => c.id === "supercell")!;
    expect(matchesQuery(sc, "SUPERCELL")).toBe(true);
    expect(matchesQuery(sc, "jatkasaaren")).toBe(true); // Jätkäsaarenlaituri
    expect(matchesQuery(sc, "gaming")).toBe(true);
    expect(matchesQuery(sc, "fintech")).toBe(false);
    expect(run({ q: "keilaranta" }).map((c) => c.id).sort()).toEqual(["iqm", "ixi", "rovio"]);
  });

  it("combines filters", () => {
    expect(run({ sector: "Gaming", hiring: true }).map((c) => c.id).sort()).toEqual(["housemarque", "supercell"]);
  });
});

describe("sorting", () => {
  it("A–Z", () => {
    const names = sortCompanies(data.companies, "az", null).map((c) => c.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en")));
  });

  it("newest puts recent founding years first and hubs (no year) last", () => {
    const list = sortCompanies(data.companies, "newest", null);
    expect(list[0]!.founded).toBe(2023);
    expect(list.at(-1)!.founded).toBeNull();
  });

  it("nearest sorts by distance from an origin", () => {
    const origin = { lat: 60.1609, lon: 24.92157 }; // Supercell HQ
    expect(sortCompanies(data.companies, "nearest", origin)[0]!.id).toBe("supercell");
  });

  it("distance is roughly right (Helsinki centre → Otaniemi ≈ 6–8 km)", () => {
    const d = distanceKm({ lat: 60.1699, lon: 24.9384 }, { lat: 60.18925, lon: 24.83138 });
    expect(d).toBeGreaterThan(5.5);
    expect(d).toBeLessThan(8);
  });
});

describe("chip counts", () => {
  it("counts each chip", () => {
    const c = chipCounts(data.companies, ctx);
    expect(c.all).toBe(54);
    expect(c.hiring).toBe(10);
    expect(c.cowork).toBe(3);
    expect(c.hub).toBe(1);
  });
});

describe("URL state", () => {
  it("parses shareable URLs", () => {
    const s = parseMapState(new URLSearchParams("sector=AI&hiring=1&company=supercell"));
    expect(s.sector).toBe("AI");
    expect(s.hiring).toBe(true);
    expect(s.company).toBe("supercell");
    expect(s.sort).toBe("nearest");
  });

  it("ignores unknown sort values", () => {
    expect(parseMapState(new URLSearchParams("sort=bogus")).sort).toBe("nearest");
    expect(serializeMapState(parseMapState(new URLSearchParams("sort=az")))).toBe("?sort=az");
  });

  it("round-trips and omits defaults", () => {
    const s = parseMapState(new URLSearchParams("sector=AI&hiring=1"));
    expect(serializeMapState(s)).toBe("?sector=AI&hiring=1");
    expect(serializeMapState(parseMapState(new URLSearchParams("")))).toBe("");
    const full = parseMapState(new URLSearchParams("company=wolt&q=food&stage=Scaleup&events=1&hub=1&cowork=1&sort=newest&list=1"));
    expect(parseMapState(new URLSearchParams(serializeMapState(full).slice(1)))).toEqual(full);
  });
});

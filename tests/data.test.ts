import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { loadSeedData } from "@/lib/data/seed";
import { companyFromRow, companyToRow, eventFromRow } from "@/lib/data/rows";

describe("seed data layer", () => {
  const data = loadSeedData();

  it("loads all 54 seed rows (51 startups + 3 hubs) in demo mode", () => {
    expect(data.demo).toBe(true);
    expect(data.companies).toHaveLength(54);
    expect(data.companies.filter((c) => c.isHub).map((c) => c.id).sort()).toEqual(["agrid", "epicenter", "maria01"]);
  });

  it("flags every seed company as unverified", () => {
    expect(data.companies.every((c) => c.verified === false)).toBe(true);
  });

  it("normalises websites and keeps coordinates in the Helsinki area", () => {
    const wolt = data.companies.find((c) => c.id === "wolt")!;
    expect(wolt.website).toBe("https://wolt.com");
    expect(data.companies.find((c) => c.id === "agrid")!.website).toBeNull();
    for (const c of data.companies) {
      expect(c.lat).toBeGreaterThan(60.0);
      expect(c.lat).toBeLessThan(60.5);
      expect(c.lon).toBeGreaterThan(24.4);
      expect(c.lon).toBeLessThan(25.4);
    }
  });

  it("marks Saidot as a Maria 01 resident from its address", () => {
    expect(data.companies.find((c) => c.id === "saidot")!.hubId).toBe("maria01");
    expect(data.companies.find((c) => c.id === "silo")!.hubId).toBeNull(); // Lapinlahdenkatu 1, not 16
  });

  it("has jobs only for known companies, with totals", () => {
    const ids = new Set(data.companies.map((c) => c.id));
    expect(data.jobs.length).toBeGreaterThan(0);
    expect(data.jobs.every((j) => ids.has(j.companyId))).toBe(true);
    expect(data.jobTotals.supercell).toBe(21);
  });

  it("never invents featured cards", () => {
    expect(data.featured).toEqual([]);
  });

  it("gives events unique ids and links hub events", () => {
    const ids = data.events.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    const epicenterEvents = data.events.filter((e) => e.companyIds.includes("epicenter"));
    expect(epicenterEvents.length).toBeGreaterThan(0);
  });
});

describe("row mappers", () => {
  it("round-trips a company", () => {
    const c = loadSeedData().companies[0]!;
    expect(companyFromRow(companyToRow(c))).toEqual(c);
  });

  it("trims Postgres time to HH:MM and maps links", () => {
    const e = eventFromRow({
      id: "x",
      date: "2026-12-04",
      time: "10:00:00",
      title: "T",
      type: "Meetup",
      venue: "V",
      organizer: "",
      free: true,
      url: "https://example.org",
      company_events: [{ company_id: "maria01" }],
    });
    expect(e.time).toBe("10:00");
    expect(e.companyIds).toEqual(["maria01"]);
  });
});

describe("getSiteData", () => {
  const env = { ...process.env };
  beforeEach(() => vi.resetModules());
  afterEach(() => {
    process.env = { ...env };
  });

  it("uses seed data when Supabase env vars are missing", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const { getSiteData } = await import("@/lib/data");
    const data = await getSiteData();
    expect(data.demo).toBe(true);
    expect(data.companies).toHaveLength(54);
  });

  it("falls back to seed data when Supabase is unreachable", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:9";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test";
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const { getSiteData } = await import("@/lib/data");
    const data = await getSiteData();
    expect(data.demo).toBe(true);
    expect(err).toHaveBeenCalled();
  }, 20_000);
});

describe("fetchAll", () => {
  it("pages until a short page", async () => {
    const { fetchAll } = await import("@/lib/data/supabase");
    const all = Array.from({ length: 2345 }, (_, i) => i);
    const calls: [number, number][] = [];
    const rows = await fetchAll<number>(async (a, b) => {
      calls.push([a, b]);
      return { data: all.slice(a, b + 1), error: null };
    });
    expect(rows).toHaveLength(2345);
    expect(calls).toEqual([
      [0, 999],
      [1000, 1999],
      [2000, 2999],
    ]);
  });

  it("throws on errors", async () => {
    const { fetchAll } = await import("@/lib/data/supabase");
    await expect(fetchAll(async () => ({ data: null, error: { message: "boom" } }))).rejects.toMatchObject({ message: "boom" });
  });
});

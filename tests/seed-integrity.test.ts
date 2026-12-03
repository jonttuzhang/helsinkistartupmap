import { describe, expect, it } from "vitest";
import companies from "@/seed/companies.json";
import events from "@/seed/events.json";
import boards from "@/seed/ats-boards.json";
import { isRelevantLocation } from "@/lib/jobs/location";
import { inHelsinkiArea } from "@/lib/geocode";

const ids = new Set(companies.map((c) => c.id));

describe("seed data integrity", () => {
  it("company ids are unique and URL-safe", () => {
    expect(ids.size).toBe(companies.length);
    for (const c of companies) expect(c.id).toMatch(/^[a-z0-9][a-z0-9-]{0,62}$/);
  });

  it("every company is in the Helsinki area with a description", () => {
    for (const c of companies) {
      expect(inHelsinkiArea(c.lat, c.lon), c.id).toBe(true);
      expect(c.desc.length, c.id).toBeGreaterThan(10);
      expect(c.desc.length, c.id).toBeLessThanOrEqual(500);
    }
  });

  it("every job board belongs to a known company", () => {
    for (const id of Object.keys(boards)) expect(ids.has(id), id).toBe(true);
  });

  it("events have valid dates, times and https links", () => {
    for (const e of events) {
      expect(e.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(Date.parse(e.date))).toBe(false);
      if (e.time) expect(e.time).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
      expect(e.url).toMatch(/^https:\/\//);
    }
  });

  it("the location filter keeps Finnish locations from the snapshot", () => {
    expect(isRelevantLocation(["Helsinki (HQ), Finland"])).toBe(true);
  });
});

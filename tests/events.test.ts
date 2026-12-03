import { describe, expect, it } from "vitest";
import { formatEventDate, groupEventsByDate, helsinkiToday, namesMatch, upcomingEvents } from "@/lib/events";
import { loadSeedData } from "@/lib/data/seed";

describe("event ↔ company matching", () => {
  it("matches exact and prefix names at word boundaries", () => {
    expect(namesMatch("Epicenter Helsinki", "Epicenter Helsinki")).toBe(true);
    expect(namesMatch("Epicenter", "Epicenter Helsinki")).toBe(true);
    expect(namesMatch("Viima, Espoo", "Viima")).toBe(true);
    expect(namesMatch("Maria 01", "Maria 01")).toBe(true);
  });

  it("does not match short or partial words", () => {
    expect(namesMatch("AI Club", "AI")).toBe(false);
    expect(namesMatch("Monday Meetup", "Monda")).toBe(false);
    expect(namesMatch("Aalto University, Espoo", "A Grid")).toBe(false);
  });

  it("links seed events to Maria 01, Epicenter and Viima", () => {
    const linked = new Set(loadSeedData().events.flatMap((e) => e.companyIds));
    expect(linked.has("maria01")).toBe(true);
    expect(linked.has("epicenter")).toBe(true);
    expect(linked.has("viima")).toBe(true);
  });
});

describe("event dates", () => {
  it("helsinkiToday uses Helsinki time", () => {
    // 23:30 UTC on 3 Dec is already 4 Dec in Helsinki (UTC+2).
    expect(helsinkiToday(new Date("2026-12-03T23:30:00Z"))).toBe("2026-12-04");
  });

  it("filters past events and sorts by date + time", () => {
    const evs = loadSeedData().events;
    const up = upcomingEvents(evs, "2026-12-08");
    expect(up.every((e) => e.date >= "2026-12-08")).toBe(true);
    const keys = up.map((e) => e.date + (e.time ?? ""));
    expect(keys).toEqual([...keys].sort());
  });

  it("groups by date", () => {
    const groups = groupEventsByDate(upcomingEvents(loadSeedData().events, "2026-01-01"));
    expect(groups.find((g) => g.date === "2026-12-08")!.events.length).toBeGreaterThan(1);
  });

  it("formats dates", () => {
    expect(formatEventDate("2026-12-04")).toBe("Friday 4 December 2026");
    expect(formatEventDate("2026-12-04", { year: false })).toBe("Friday 4 December");
  });
});

import { describe, expect, it } from "vitest";
import { eventTypes, filterEvents, monthLabel } from "@/lib/events-view";
import { loadSeedData } from "@/lib/data/seed";

const events = loadSeedData().events;

describe("events view", () => {
  it("filters by type, free and search", () => {
    expect(filterEvents(events, { type: "Workshop" }).every((e) => e.type === "Workshop")).toBe(true);
    expect(filterEvents(events, { free: true }).every((e) => e.free)).toBe(true);
    expect(filterEvents(events, { q: "epicenter" }).length).toBeGreaterThan(0);
    expect(filterEvents(events, { q: "zzzz" })).toHaveLength(0);
  });
  it("counts types", () => {
    const types = eventTypes(events);
    expect(types.reduce((n, t) => n + t.count, 0)).toBe(events.length);
  });
  it("labels months", () => expect(monthLabel("2027-01-15")).toBe("January 2027"));
});

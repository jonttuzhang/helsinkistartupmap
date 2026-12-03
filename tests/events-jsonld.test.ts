import { describe, expect, it } from "vitest";
import { eventsJsonLd, helsinkiOffset } from "@/lib/events-jsonld";
import { loadSeedData } from "@/lib/data/seed";

describe("event structured data", () => {
  it("uses Helsinki's offset on either side of DST", () => {
    expect(helsinkiOffset("2026-12-04")).toBe("+02:00");
    expect(helsinkiOffset("2027-06-15")).toBe("+03:00");
  });

  it("builds an ItemList of Events", () => {
    const ld = eventsJsonLd(loadSeedData().events);
    expect(ld.itemListElement).toHaveLength(25);
    const first = ld.itemListElement[0]!.item;
    expect(first["@type"]).toBe("Event");
    expect(first.startDate).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00\+0[23]:00$/);
    expect(first.url).toMatch(/^https:/);
  });
});

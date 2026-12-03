import { describe, expect, it } from "vitest";
import { geocodeUrl, inHelsinkiArea, parseGeocode } from "@/lib/geocode";
import { loadSeedData } from "@/lib/data/seed";

describe("geocoding", () => {
  it("builds a Finland-restricted Nominatim query", () => {
    const u = new URL(geocodeUrl("https://nominatim.openstreetmap.org/search", "Lapinlahdenkatu 16, Helsinki"));
    expect(u.searchParams.get("q")).toBe("Lapinlahdenkatu 16, Helsinki, Finland");
    expect(u.searchParams.get("countrycodes")).toBe("fi");
    expect(u.searchParams.get("format")).toBe("jsonv2");
  });

  it("parses the first result and rounds to ~1 m", () => {
    const r = parseGeocode([{ lat: "60.1671612", lon: "24.9213712", display_name: "Lapinlahdenkatu 16, Helsinki" }]);
    expect(r).toEqual({ lat: 60.16716, lon: 24.92137, label: "Lapinlahdenkatu 16, Helsinki", inHelsinkiArea: true });
  });

  it("returns null for empty or malformed responses", () => {
    expect(parseGeocode([])).toBeNull();
    expect(parseGeocode({})).toBeNull();
    expect(parseGeocode([{ lat: "x", lon: "y" }])).toBeNull();
  });

  it("flags places outside the Helsinki area", () => {
    expect(inHelsinkiArea(61.4978, 23.761)).toBe(false); // Tampere
    for (const c of loadSeedData().companies) expect(inHelsinkiArea(c.lat, c.lon)).toBe(true);
  });
});

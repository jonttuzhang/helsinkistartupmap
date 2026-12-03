import { describe, expect, it, vi } from "vitest";
import { enhanceStyle, fallbackStyle, loadStyle, type StyleJson } from "@/lib/map/style";

const omt: StyleJson = {
  version: 8,
  sources: { openmaptiles: { type: "vector", url: "https://example.org/tiles" } },
  layers: [
    { id: "background", type: "background" },
    { id: "road", type: "line", source: "openmaptiles", "source-layer": "transportation" },
    { id: "label", type: "symbol", source: "openmaptiles", "source-layer": "place" },
  ],
};

describe("map style", () => {
  it("adds metro, tram and 3D buildings below the labels", () => {
    const ids = enhanceStyle(omt, "light").layers.map((l) => l.id);
    expect(ids).toEqual(["background", "road", "hsm-metro", "hsm-tram", "hsm-buildings-3d", "label"]);
  });

  it("leaves styles without an OpenMapTiles source alone", () => {
    const s = fallbackStyle("dark");
    expect(enhanceStyle(s, "dark")).toBe(s);
  });

  it("falls back to a blank style when the fetch fails", async () => {
    const failing = vi.fn().mockRejectedValue(new Error("offline")) as unknown as typeof fetch;
    const res = await loadStyle("https://x", "light", failing);
    expect(res.ok).toBe(false);
    expect(res.style.layers).toHaveLength(1);
  });

  it("loads and enhances a valid style", async () => {
    const ok = vi.fn().mockResolvedValue(new Response(JSON.stringify(omt))) as unknown as typeof fetch;
    const res = await loadStyle("https://x", "dark", ok);
    expect(res.ok).toBe(true);
    expect(res.style.layers.some((l) => l.id === "hsm-metro")).toBe(true);
  });
});

describe("calm palette for liberty-like styles", () => {
  const liberty: StyleJson = {
    version: 8,
    sources: { openmaptiles: { type: "vector", url: "https://example.org/tiles" } },
    layers: [
      { id: "background", type: "background", paint: { "background-color": "#f8f4f0" } },
      { id: "water", type: "fill", source: "openmaptiles", "source-layer": "water", paint: { "fill-color": "#9cf" } },
      { id: "park", type: "fill", source: "openmaptiles", "source-layer": "park", paint: { "fill-color": "#d8e8c8" } },
      { id: "building", type: "fill", source: "openmaptiles", "source-layer": "building", paint: {} },
      { id: "building-3d", type: "fill-extrusion", source: "openmaptiles", "source-layer": "building", paint: {} },
      { id: "road_trunk_primary_casing", type: "line", source: "openmaptiles", "source-layer": "transportation", paint: { "line-color": "#e9ac77" } },
      { id: "road_trunk_primary", type: "line", source: "openmaptiles", "source-layer": "transportation", paint: { "line-color": "#fea" } },
      { id: "highway-shield-non-us", type: "symbol", source: "openmaptiles", "source-layer": "transportation_name", layout: { "text-field": "{ref}" } },
      { id: "poi_r20", type: "symbol", source: "openmaptiles", "source-layer": "poi", layout: { "text-field": "{name}" } },
      { id: "label_city", type: "symbol", source: "openmaptiles", "source-layer": "place", layout: { "text-field": "{name}" }, paint: { "text-color": "#333" } },
    ],
  };

  it("repaints roads, water, parks and labels in our palette", async () => {
    const { calmStyle, PALETTES } = await import("@/lib/map/style");
    const s = calmStyle(liberty, "light");
    const byId = Object.fromEntries(s.layers.map((l) => [l.id, l])) as unknown as Record<string, { paint: Record<string, unknown>; layout: Record<string, unknown> }>;
    expect(byId.road_trunk_primary!.paint["line-color"]).toBe(PALETTES.light.roadMajor);
    expect(byId.road_trunk_primary_casing!.paint["line-color"]).toBe(PALETTES.light.casing);
    expect(byId.water!.paint["fill-color"]).toBe(PALETTES.light.water);
    expect(byId.park!.paint["fill-color"]).toBe(PALETTES.light.park);
    expect(byId["highway-shield-non-us"]!.layout.visibility).toBe("none");
    expect(byId.poi_r20!.layout.visibility).toBe("none");
    expect(byId.label_city!.paint["text-halo-color"]).toBe(PALETTES.light.halo);
    expect(calmStyle(liberty, "dark").layers[0]!.paint).toEqual({ "background-color": PALETTES.dark.background });
  });

  it("keeps the style's own 3D buildings instead of adding a second layer", () => {
    const ids = enhanceStyle(liberty, "light").layers.map((l) => l.id);
    expect(ids.filter((id) => id.includes("3d"))).toEqual(["building-3d"]);
    expect(ids).toContain("hsm-metro");
  });

  it("leaves other styles' colours alone", async () => {
    const { calmStyle } = await import("@/lib/map/style");
    expect(calmStyle(omt, "light")).toBe(omt);
  });
});

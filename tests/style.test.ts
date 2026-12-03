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

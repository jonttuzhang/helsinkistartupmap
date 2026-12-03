/**
 * Style helpers for MapLibre. We fetch the provider's style JSON ourselves so we can
 * (1) add Helsinki-specific layers (metro + tram lines in HSL colours, 3D buildings) and
 * (2) fall back to a blank style when tiles are unreachable, so markers still work.
 * Types are kept loose on purpose: this works on any style spec JSON.
 */

export type Theme = "light" | "dark";

type Layer = { id: string; type: string; source?: string; [k: string]: unknown };
export type StyleJson = {
  version: 8;
  sources: Record<string, { type: string; [k: string]: unknown }>;
  layers: Layer[];
  [k: string]: unknown;
};

/** HSL (Helsinki Region Transport) line colours. */
export const HSL_COLORS = { metro: "#FF6319", tram: "#00985F" } as const;

export const MAP_BG = { light: "#EEF1F3", dark: "#11171D" } as const;

/** A style with no tiles: used offline / when the tile server fails. */
export function fallbackStyle(theme: Theme): StyleJson {
  return {
    version: 8,
    name: "hsm-fallback",
    sources: {},
    layers: [{ id: "background", type: "background", paint: { "background-color": MAP_BG[theme] } }],
  };
}

/** The OpenMapTiles-schema vector source in the style, if any (OpenFreeMap calls it "openmaptiles"). */
export function findOmtSource(style: StyleJson): string | null {
  if (style.sources.openmaptiles?.type === "vector") return "openmaptiles";
  const usesTransportation = style.layers.find((l) => l["source-layer"] === "transportation" && l.source);
  return (usesTransportation?.source as string | undefined) ?? null;
}

export function enhanceStyle(style: StyleJson, theme: Theme): StyleJson {
  const source = findOmtSource(style);
  if (!source) return style;
  const layers = [...style.layers];
  const firstSymbol = layers.findIndex((l) => l.type === "symbol");
  const insertAt = firstSymbol === -1 ? layers.length : firstSymbol;
  const dark = theme === "dark";

  const rail = (id: string, subclasses: string[], color: string, width: number[]): Layer => ({
    id,
    type: "line",
    source,
    "source-layer": "transportation",
    minzoom: 10,
    filter: ["in", ["get", "subclass"], ["literal", subclasses]],
    layout: { "line-cap": "round", "line-join": "round" },
    paint: {
      "line-color": color,
      "line-width": ["interpolate", ["linear"], ["zoom"], 10, width[0], 14, width[1], 18, width[2]],
      // Metro runs mostly in tunnels: show them, but quieter.
      "line-opacity": ["case", ["==", ["get", "brunnel"], "tunnel"], dark ? 0.55 : 0.6, 0.95],
    },
  });

  const added: Layer[] = [
    rail("hsm-metro", ["subway"], HSL_COLORS.metro, [1.2, 2.6, 5]),
    rail("hsm-tram", ["tram", "light_rail"], HSL_COLORS.tram, [0.8, 1.8, 3.5]),
  ];

  const buildings3d: Layer = {
    id: "hsm-buildings-3d",
    type: "fill-extrusion",
    source,
    "source-layer": "building",
    minzoom: 15,
    paint: {
      "fill-extrusion-color": dark ? "#2A333D" : "#DDE2E7",
      "fill-extrusion-height": ["interpolate", ["linear"], ["zoom"], 15, 0, 16, ["coalesce", ["get", "render_height"], 0]],
      "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
      "fill-extrusion-opacity": 0.75,
    },
  };

  layers.splice(insertAt, 0, ...added);
  // Buildings go above everything but labels too, after the transit lines.
  layers.splice(insertAt + added.length, 0, buildings3d);
  return { ...style, layers };
}

/** Fetch a style URL with a timeout; returns the enhanced style or the fallback. */
export async function loadStyle(
  url: string,
  theme: Theme,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 8000,
): Promise<{ style: StyleJson; ok: boolean }> {
  try {
    const res = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = (await res.json()) as StyleJson;
    if (json?.version !== 8 || !Array.isArray(json.layers)) throw new Error("Not a style");
    return { style: enhanceStyle(json, theme), ok: true };
  } catch {
    return { style: fallbackStyle(theme), ok: false };
  }
}

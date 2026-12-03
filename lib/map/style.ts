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

/**
 * A calm Helsinki palette applied to detailed OpenMapTiles styles (OpenFreeMap "liberty"):
 * keeps the detail (parks, water, POIs, transit stops, street names) but swaps the
 * yellow-road look for white streets on granite, soft parks and a Baltic-blue sea.
 */
export const PALETTES = {
  light: {
    background: "#eef0f2",
    residential: "#e8ebee",
    park: "#d7ead2",
    wood: "#cfe3c8",
    water: "#b9d3ea",
    sand: "#efe9dc",
    building: "#e0e3e7",
    buildingOutline: "#d2d6db",
    building3d: "#e3e6ea",
    road: "#ffffff",
    roadMajor: "#ffffff",
    casing: "#d3d8de",
    tunnel: "#f4f5f7",
    rail: "#b9c0c8",
    path: "#c9ced5",
    label: "#3b4652",
    labelMinor: "#5e6a76",
    halo: "#ffffff",
    waterLabel: "#3f6f99",
  },
  dark: {
    background: "#11171d",
    residential: "#151c23",
    park: "#17261d",
    wood: "#18281f",
    water: "#0c2236",
    sand: "#1d1f1b",
    building: "#1d252e",
    buildingOutline: "#26303a",
    building3d: "#222b35",
    road: "#2a343f",
    roadMajor: "#36424f",
    casing: "#1a2129",
    tunnel: "#1f2730",
    rail: "#3a4552",
    path: "#2c3540",
    label: "#c3ccd5",
    labelMinor: "#8e9aa6",
    halo: "#11171d",
    waterLabel: "#7fa8cc",
  },
} as const;

type Paint = Record<string, unknown>;
type Layout = Record<string, unknown>;

/** True for OpenFreeMap's liberty/bright-style layer naming, which calmStyle knows how to repaint. */
export function isLibertyLike(style: StyleJson): boolean {
  const ids = new Set(style.layers.map((l) => l.id));
  return ids.has("road_trunk_primary") && ids.has("building") && ids.has("water");
}

export function calmStyle(style: StyleJson, theme: Theme): StyleJson {
  if (!isLibertyLike(style)) return style;
  const c = PALETTES[theme];
  const layers = style.layers.map((l) => {
    const id = l.id;
    const paint: Paint = { ...((l.paint as Paint) ?? {}) };
    const layout: Layout = { ...((l.layout as Layout) ?? {}) };
    const set = (k: string, v: unknown) => {
      paint[k] = v;
    };
    if (l.type === "background") set("background-color", c.background);
    else if (id === "landuse_residential") set("fill-color", c.residential);
    else if (/^park$|landcover_grass|landuse_pitch|landuse_cemetery/.test(id) && l.type === "fill") set("fill-color", c.park);
    else if (id === "park_outline") layout.visibility = "none";
    else if (/landcover_wood|landcover_wetland/.test(id)) set("fill-color", c.wood);
    else if (/landcover_sand/.test(id)) set("fill-color", c.sand);
    else if (/landuse_(hospital|school|track)|aeroway_fill/.test(id)) set("fill-color", c.residential);
    else if (id === "water" || id === "natural_earth") {
      if (l.type === "fill") set("fill-color", c.water);
    } else if (/^waterway/.test(id) && l.type === "line") set("line-color", c.water);
    else if (id === "building") {
      set("fill-color", c.building);
      set("fill-outline-color", c.buildingOutline);
    } else if (id === "building-3d") {
      set("fill-extrusion-color", c.building3d);
      set("fill-extrusion-opacity", 0.55);
    } else if (/_casing$/.test(id) && l.type === "line") set("line-color", c.casing);
    else if (/rail_hatching$/.test(id)) layout.visibility = "none";
    else if (/(major|transit)_rail$/.test(id)) set("line-color", c.rail);
    else if (/path_pedestrian/.test(id)) set("line-color", c.path);
    else if (/^tunnel_/.test(id) && l.type === "line") set("line-color", c.tunnel);
    else if (/^(road|bridge)_(motorway|trunk_primary)/.test(id) && l.type === "line") set("line-color", c.roadMajor);
    else if (/^(road|bridge)_/.test(id) && l.type === "line") set("line-color", c.road);
    else if (id === "road_area_pattern") layout.visibility = "none";
    else if (/one_way_arrow|shield|poi_r20/.test(id)) layout.visibility = "none"; // calmer: no shields, arrows or minor POIs
    if (l.type === "symbol") {
      const water = /water/.test(id);
      if ("text-color" in paint || layout["text-field"]) {
        set("text-color", water ? c.waterLabel : /poi|highway-name-(minor|path)/.test(id) ? c.labelMinor : c.label);
        set("text-halo-color", c.halo);
        if (!("text-halo-width" in paint)) set("text-halo-width", 1.2);
      }
    }
    return { ...l, paint, layout };
  });
  return { ...style, layers };
}

export function enhanceStyle(style: StyleJson, theme: Theme): StyleJson {
  const source = findOmtSource(style);
  if (!source) return style;
  style = calmStyle(style, theme);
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
      // Metro runs mostly in tunnels: show them, but quieter. Dark mode is toned down overall.
      "line-opacity": ["case", ["==", ["get", "brunnel"], "tunnel"], dark ? 0.5 : 0.6, dark ? 0.75 : 0.95],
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
  // Our 3D buildings only when the style has none of its own (liberty ships "building-3d").
  if (!layers.some((l) => l.type === "fill-extrusion")) layers.splice(insertAt + added.length, 0, buildings3d);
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

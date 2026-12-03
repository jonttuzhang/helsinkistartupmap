"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as MlMap, Marker, GeoJSONSource, MapGeoJSONFeature, StyleSpecification, MapSourceDataEvent } from "maplibre-gl";
import type { Company } from "@/lib/types";
import { config } from "@/lib/config";
import { loadStyle, type Theme } from "@/lib/map/style";
import { monogram, monogramColor } from "@/lib/text";
import { overlapOffsets } from "@/lib/map/spread";

type Props = {
  companies: Company[];
  selectedId: string | null;
  hiringIds: ReadonlySet<string>;
  onSelect: (id: string) => void;
  onCenterChange?: (center: { lat: number; lon: number }) => void;
  /** Called when the user presses the locate button and allows location. */
  onUserLocation?: (pos: { lat: number; lon: number }) => void;
  /** A fly-to request: `n` bumps for each request, `id` is the company to fly to. */
  fly: { id: string | null; n: number };
  /** Extra padding (px) so the flown-to company is not hidden behind panels. */
  padding?: { left?: number; right?: number; bottom?: number; top?: number };
};

const SOURCE = "companies";
const HIT_LAYER = "hsm-companies";

function toGeoJSON(companies: Company[], excludeId: string | null = null): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: "FeatureCollection",
    features: companies.filter((c) => c.id !== excludeId).map((c) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [c.lon, c.lat] },
      properties: { id: c.id },
    })),
  };
}

function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function MapView({ companies, selectedId, hiringIds, onSelect, onCenterChange, onUserLocation, fly, padding }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const markersRef = useRef(new Map<string, Marker>());
  const byIdRef = useRef(new Map<string, Company>());
  const offsetsRef = useRef(new Map<string, [number, number]>());
  const propsRef = useRef({ selectedId, hiringIds, onSelect, onCenterChange, onUserLocation, companies });
  const [tilesOk, setTilesOk] = useState(true);
  const [ready, setReady] = useState(false);

  // Latest props for MapLibre's event handlers (registered once). Declared first so it runs
  // before the effects below that read these refs.
  useEffect(() => {
    propsRef.current = { selectedId, hiringIds, onSelect, onCenterChange, onUserLocation, companies };
    byIdRef.current = new Map(companies.map((c) => [c.id, c]));
    offsetsRef.current = overlapOffsets(companies);
  });

  /* ---------- create the map once ---------- */
  useEffect(() => {
    let cancelled = false;
    let observer: MutationObserver | null = null;
    const markers = markersRef.current;

    (async () => {
      // Let the page paint and hydrate first: MapLibre's startup is the heaviest work on the page.
      await new Promise<void>((resolve) =>
        "requestIdleCallback" in window ? window.requestIdleCallback(() => resolve(), { timeout: 1200 }) : setTimeout(resolve, 150),
      );
      if (cancelled) return;
      const maplibregl = await import("maplibre-gl");
      maplibregl.setWorkerUrl(`/vendor/maplibre-gl-worker.mjs?v=${maplibregl.getVersion()}`);
      const theme = currentTheme();
      const { style, ok } = await loadStyle(theme === "dark" ? config.mapStyleDark : config.mapStyleLight, theme);
      if (cancelled || !containerRef.current) return;
      setTilesOk(ok);

      const map = new maplibregl.Map({
        container: containerRef.current,
        style: style as unknown as StyleSpecification,
        ...initialView(propsRef.current.companies),
        minZoom: 8,
        maxZoom: 19,
        maxPitch: 60,
        // Attribution is server-rendered by app/page.tsx so it shows before the map loads.
        attributionControl: false,
        cooperativeGestures: false,
      });
      mapRef.current = map;
      // Debug/test handle: window.__hsmMap.jumpTo({ center, zoom }).
      (window as unknown as { __hsmMap?: MlMap }).__hsmMap = map;
      // Top right: clear of the card row (desktop) and the bottom sheets (phones).
      map.addControl(new maplibregl.NavigationControl({ showCompass: true, visualizePitch: true }), "top-right");
      // "Where am I?" Only asks for location when pressed.
      const geolocate = new maplibregl.GeolocateControl({
        positionOptions: { enableHighAccuracy: false },
        trackUserLocation: false,
        showAccuracyCircle: false,
      });
      geolocate.on("geolocate", (e: { coords: { latitude: number; longitude: number } }) =>
        propsRef.current.onUserLocation?.({ lat: e.coords.latitude, lon: e.coords.longitude }),
      );
      map.addControl(geolocate, "top-right");

      const ensureLayer = () => {
        if (!map.getSource(SOURCE)) {
          map.addSource(SOURCE, {
            type: "geojson",
            data: toGeoJSON(propsRef.current.companies, propsRef.current.selectedId),
            cluster: true,
            clusterRadius: 36,
            // Clusters only when zoomed out over the whole region; from city zoom every logo shows
            // (overlapping is fine, like a street map). The selected company is never clustered.
            clusterMaxZoom: 12,
          });
        }
        // Invisible layer: makes MapLibre tile the source so we can read clusters for HTML markers.
        if (!map.getLayer(HIT_LAYER)) {
          map.addLayer({ id: HIT_LAYER, type: "circle", source: SOURCE, paint: { "circle-radius": 1, "circle-opacity": 0 } });
        }
      };

      const syncMarkers = () => {
        if (!map.getSource(SOURCE)) return;
        const features = map.querySourceFeatures(SOURCE) as MapGeoJSONFeature[];
        const seen = new Set<string>();
        const { selectedId: sel, hiringIds: hiring } = propsRef.current;
        for (const f of features) {
          const props = f.properties as { cluster?: boolean; cluster_id?: number; point_count?: number; id?: string };
          const coords = (f.geometry as GeoJSON.Point).coordinates as [number, number];
          // Cluster ids are reused after setData, so include the count + position in the key.
          const key = props.cluster
            ? `cluster:${props.cluster_id}:${props.point_count}:${coords[0].toFixed(5)},${coords[1].toFixed(5)}`
            : `company:${props.id}`;
          if (seen.has(key)) continue;
          seen.add(key);
          let marker = markers.get(key);
          if (!marker) {
            const el = props.cluster
              ? clusterElement(props.point_count ?? 0, () => {
                  const src = map.getSource(SOURCE) as GeoJSONSource;
                  void Promise.resolve(src.getClusterExpansionZoom(props.cluster_id!)).then((zoom) =>
                    map.easeTo({ center: coords, zoom: Math.min(zoom + 0.3, 17) }),
                  );
                })
              : companyElement(byIdRef.current.get(props.id!), () => propsRef.current.onSelect(props.id!));
            if (!el) continue;
            const offset = props.cluster ? undefined : offsetsRef.current.get(props.id!);
            const created = new maplibregl.Marker({ element: el, offset }).setLngLat(coords).addTo(map);
            markers.set(key, created);
            marker = created;
          }
          if (!props.cluster) {
            // Offsets depend on which companies are visible, so refresh them on every sync.
            marker.setOffset(offsetsRef.current.get(props.id!) ?? [0, 0]);
            const btn = marker.getElement().querySelector("button");
            btn?.setAttribute("aria-pressed", String(props.id === sel));
            marker.getElement().querySelector(".hiring-dot")?.toggleAttribute("hidden", !hiring.has(props.id!));
          }
        }
        // The selected company is kept out of the clustered source; draw it on its own.
        const selected = sel ? byIdRef.current.get(sel) : undefined;
        if (selected && propsRef.current.companies.some((c) => c.id === sel)) {
          const key = `company:${sel}`;
          seen.add(key);
          let marker = markers.get(key);
          if (!marker) {
            const el = companyElement(selected, () => propsRef.current.onSelect(selected.id));
            if (el) {
              marker = new maplibregl.Marker({ element: el }).setLngLat([selected.lon, selected.lat]).addTo(map);
              markers.set(key, marker);
            }
          }
          if (marker) {
            marker.setOffset(offsetsRef.current.get(selected.id) ?? [0, 0]);
            marker.getElement().querySelector("button")?.setAttribute("aria-pressed", "true");
            marker.getElement().querySelector(".hiring-dot")?.toggleAttribute("hidden", !hiring.has(selected.id));
          }
        }
        for (const [key, m] of markers) {
          if (!seen.has(key)) {
            m.remove();
            markers.delete(key);
          }
        }
      };

      let scheduled = false;
      const scheduleSync = () => {
        if (scheduled) return;
        scheduled = true;
        requestAnimationFrame(() => {
          scheduled = false;
          syncMarkers();
        });
      };

      map.on("load", () => {
        ensureLayer();
        setReady(true);
        scheduleSync();
      });
      map.on("style.load", ensureLayer);
      map.on("sourcedata", (e: MapSourceDataEvent) => e.sourceId === SOURCE && scheduleSync());
      map.on("moveend", () => {
        scheduleSync();
        // Exposed for tests and debugging.
        map.getContainer().parentElement?.parentElement?.setAttribute("data-zoom", map.getZoom().toFixed(1));
        const c = map.getCenter();
        propsRef.current.onCenterChange?.({ lat: c.lat, lon: c.lng });
      });
      map.on("zoomend", scheduleSync);
      (map as unknown as { __sync: () => void }).__sync = scheduleSync;

      // Swap the base style when the theme changes; our source + layer are re-added on style.load.
      observer = new MutationObserver(async () => {
        const t = currentTheme();
        const next = await loadStyle(t === "dark" ? config.mapStyleDark : config.mapStyleLight, t);
        if (cancelled) return;
        setTilesOk(next.ok);
        map.setStyle(next.style as unknown as StyleSpecification, { diff: false });
      });
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    })();

    return () => {
      cancelled = true;
      observer?.disconnect();
      for (const m of markers.values()) m.remove();
      markers.clear();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  /* ---------- data changes ---------- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const src = map.getSource(SOURCE) as GeoJSONSource | undefined;
    // Drop company markers so they are rebuilt with fresh data (logos, names).
    src?.setData(toGeoJSON(companies, selectedId));
  }, [companies, selectedId, ready]);

  /* ---------- selection highlight ---------- */
  useEffect(() => {
    const map = mapRef.current as (MlMap & { __sync?: () => void }) | null;
    map?.__sync?.();
  }, [selectedId, hiringIds, ready]);

  /* ---------- keep a clicked company out from under the card ---------- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !selectedId) return;
    const c = byIdRef.current.get(selectedId);
    if (!c) return;
    const el = map.getContainer();
    const phone = window.matchMedia("(max-width: 767px)").matches;
    const pt = map.project([c.lon, c.lat]);
    // Visible area not covered by the card (right panel on desktop, bottom sheet on phones).
    const box = phone
      ? { left: 0, right: el.clientWidth, top: 60, bottom: el.clientHeight * 0.4 }
      : { left: (padding?.left ?? 24) + 10, right: el.clientWidth - 470, top: 140, bottom: el.clientHeight - (padding?.bottom ?? 24) };
    if (pt.x >= box.left && pt.x <= box.right && pt.y >= box.top && pt.y <= box.bottom) return;
    map.easeTo({
      center: [c.lon, c.lat],
      padding: phone
        ? { top: 60, bottom: Math.round(el.clientHeight * 0.6), left: 0, right: 0 }
        : { top: 140, bottom: padding?.bottom ?? 24, left: box.left, right: 470 },
      duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 500,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the selection changes
  }, [selectedId, ready]);

  /* ---------- fly to selection ---------- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !fly.id || fly.n === 0) return;
    const c = byIdRef.current.get(fly.id);
    if (!c) return;
    map.flyTo({
      center: [c.lon, c.lat],
      zoom: Math.max(map.getZoom(), 15),
      // Phones: the card is a bottom sheet, so keep the company in the top part of the map.
      padding: window.matchMedia("(max-width: 767px)").matches
        ? { top: 70, left: 24, right: 24, bottom: Math.round(map.getContainer().clientHeight * 0.55) }
        : { top: 140, left: 24, right: 24, bottom: 24, ...padding },
      duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1200,
      essential: true,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fly only when asked (fly.n), not on padding changes
  }, [fly.n, ready]);

  return (
    <div className="absolute inset-0" data-testid="map" data-ready={ready ? "true" : "false"}>
      <div className="absolute inset-0">
        {/* MapLibre sets position: relative on its container, so size it with h/w, not inset. */}
        <div ref={containerRef} className="h-full w-full" role="region" aria-label="Map of Helsinki startups" />
      </div>
      {!tilesOk && (
        <p className="pointer-events-none absolute bottom-10 left-1/2 z-10 -translate-x-1/2 rounded-full bg-overlay px-3 py-1 text-xs text-muted shadow-float">
          Map tiles could not be loaded. Showing company locations only.
        </p>
      )}
    </div>
  );
}

/* ---------- marker DOM (plain DOM: MapLibre owns these elements) ---------- */

function companyElement(c: Company | undefined, onClick: () => void): HTMLElement | null {
  if (!c) return null;
  const wrap = document.createElement("div");
  wrap.className = "hsm-marker-wrap";
  wrap.dataset.name = c.name; // shown as a label on hover/focus (CSS)
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `hsm-marker${c.isHub ? " is-hub" : ""}`;
  btn.dataset.companyId = c.id;
  btn.title = c.name;
  // Name as visually hidden text (not aria-label), so the accessible name contains the visible monogram's context.
  const name = document.createElement("span");
  name.className = "sr-only";
  name.textContent = c.name;
  btn.appendChild(name);
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    onClick();
  });
  const mono = () => {
    const span = document.createElement("span");
    span.className = "mono";
    span.setAttribute("aria-hidden", "true"); // the button's aria-label carries the full name
    span.style.background = monogramColor(c.id);
    span.textContent = monogram(c.name);
    return span;
  };
  if (c.logoUrl) {
    const img = document.createElement("img");
    img.src = c.logoUrl;
    img.alt = "";
    img.loading = "lazy";
    img.onerror = () => img.replaceWith(mono());
    btn.appendChild(img);
  } else {
    btn.appendChild(mono());
  }
  const dot = document.createElement("span");
  dot.className = "hiring-dot";
  dot.hidden = true;
  dot.setAttribute("aria-hidden", "true");
  wrap.append(btn, dot);
  return wrap;
}

function clusterElement(count: number, onClick: () => void): HTMLElement {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "hsm-cluster";
  btn.dataset.cluster = String(count);
  btn.textContent = String(count);
  btn.setAttribute("aria-label", `${count} companies here. Zoom in`);
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    onClick();
  });
  return btn;
}

/**
 * Start on the city centre, like a street map, so logos are visible straight away
 * (Kamppi–Kluuvi, where most startups are). Espoo and Vantaa are a scroll or zoom away.
 */
function initialView(companies: Company[]) {
  void companies;
  const narrow = window.innerWidth < 768;
  return { center: [24.935, 60.1675] as [number, number], zoom: narrow ? 13.1 : 13.4 };
}

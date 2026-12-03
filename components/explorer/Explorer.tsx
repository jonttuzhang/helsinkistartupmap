"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Company, Featured, StartupEvent } from "@/lib/types";
import {
  applyFilters,
  chipCounts,
  companyIdsWithEvents,
  DEFAULT_FILTERS,
  isFiltered,
  sortCompanies,
  type Filters,
} from "@/lib/filters";
import { parseMapState, serializeMapState, type MapUrlState } from "@/lib/url-state";
import { useSearchParams } from "next/navigation";
import { NO_PARAMS, type ParamsLike } from "@/lib/use-url";
import { HELSINKI_CENTER } from "@/lib/config";
import { FilterBar } from "./FilterBar";
import { CompanyList } from "./CompanyList";
import { CompanyCard } from "./CompanyCard";
import { FeaturedRow } from "./FeaturedRow";
import { BottomCards } from "./BottomCards";

// MapLibre touches window/WebGL, so it only renders in the browser.
const MapView = dynamic(() => import("../map/MapView").then((m) => m.MapView), {
  ssr: false,
  loading: () => <div className="absolute inset-0 bg-surface-2" aria-hidden="true" />,
});

export type ExplorerProps = {
  companies: Company[];
  jobTotals: Record<string, number>;
  events: StartupEvent[];
  featured: Featured[];
};

export function Explorer({ companies, jobTotals, events, featured, params = NO_PARAMS }: ExplorerProps & { params?: ParamsLike }) {
  const state = useMemo(() => parseMapState(params), [params]);
  const [origin, setOrigin] = useState<{ lat: number; lon: number }>({ lat: HELSINKI_CENTER[1], lon: HELSINKI_CENTER[0] });
  const [userLocated, setUserLocated] = useState(false);
  // A fly request carries its own target: the URL (and so `selected`) updates in a transition,
  // which can land after this state update.
  const [fly, setFly] = useState<{ id: string | null; n: number }>({ id: null, n: 0 });
  const initialFly = useRef(false);

  const setState = useCallback(
    (patch: Partial<MapUrlState>) => {
      const next = { ...parseMapState(new URLSearchParams(window.location.search)), ...patch };
      window.history.replaceState(null, "", `/${serializeMapState(next)}`);
    },
    [],
  );

  const byId = useMemo(() => new Map(companies.map((c) => [c.id, c])), [companies]);
  const eventCompanyIds = useMemo(() => companyIdsWithEvents(events), [events]);
  const ctx = useMemo(() => ({ jobTotals, eventCompanyIds }), [jobTotals, eventCompanyIds]);
  const hiringIds = useMemo(() => new Set(Object.keys(jobTotals).filter((id) => (jobTotals[id] ?? 0) > 0)), [jobTotals]);

  const filters: Filters = state;
  const visible = useMemo(() => applyFilters(companies, filters, ctx), [companies, filters, ctx]);
  const sorted = useMemo(
    () => sortCompanies(visible, state.sort, state.sort === "nearest" ? origin : null),
    [visible, state.sort, origin],
  );
  const counts = useMemo(() => chipCounts(companies, ctx), [companies, ctx]);

  // Sector/stage counts reflect the other active filters, so the menus show what you'd get.
  const sectorCounts = useMemo(() => countBy(applyFilters(companies, { ...filters, sector: null }, ctx), "sector"), [companies, filters, ctx]);
  const stageCounts = useMemo(() => countBy(applyFilters(companies, { ...filters, stage: null }, ctx), "stage"), [companies, filters, ctx]);

  const selected = state.company ? (byId.get(state.company) ?? null) : null;
  // Keep the open company on the map even when the filters would hide it.
  const mapCompanies = useMemo(
    () => (selected && !visible.some((c) => c.id === selected.id) ? [...visible, selected] : visible),
    [visible, selected],
  );

  const select = useCallback(
    (id: string, shouldFly = true) => {
      const mobile = window.matchMedia("(max-width: 767px)").matches;
      // On phones the card and list share the bottom of the screen: show the card.
      setState({ company: id, ...(mobile ? { list: false } : {}) });
      if (shouldFly) setFly((f) => ({ id, n: f.n + 1 }));
    },
    [setState],
  );

  // Deep link (/?company=supercell): fly there once the map is up.
  useEffect(() => {
    if (!initialFly.current && selected) {
      initialFly.current = true;
      setFly((f) => ({ id: selected.id, n: f.n + 1 }));
    }
  }, [selected]);

  // Escape closes the card, then the list.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || (e.target as HTMLElement).closest("[role=menu]")) return;
      if (selected) setState({ company: null });
      else if (state.list) setState({ list: false });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, state.list, setState]);

  // "Nearest" sorts from the map centre. Only if someone presses the map's locate button
  // do we use their position instead (we never ask for location unprompted).
  const onUserLocation = useCallback((pos: { lat: number; lon: number }) => {
    setUserLocated(true);
    setOrigin(pos);
  }, []);

  // Earliest upcoming event per company, for "Next event Fri 4 Dec" on the cards.
  const nextEvent = useMemo(() => {
    const m = new Map<string, string>();
    for (const e of events) for (const id of e.companyIds) if (!m.has(id) || e.date < m.get(id)!) m.set(id, e.date);
    return m;
  }, [events]);

  const onCenterChange = useCallback(
    (c: { lat: number; lon: number }) => {
      if (!userLocated) setOrigin(c);
    },
    [userLocated],
  );

  const filtered = isFiltered(filters);
  const clear = () => setState({ ...DEFAULT_FILTERS, sort: state.sort });

  const cardEvents = useMemo(() => (selected ? events.filter((e) => e.companyIds.includes(selected.id)) : []), [events, selected]);
  const residents = useMemo(
    () => (selected?.isHub ? companies.filter((c) => c.hubId === selected.id) : []),
    [companies, selected],
  );

  return (
    <div className="absolute inset-0">
      <h1 className="sr-only">Helsinki startups on a map</h1>
      <MapView
        companies={mapCompanies}
        selectedId={selected?.id ?? null}
        hiringIds={hiringIds}
        onSelect={(id) => select(id, false)}
        onCenterChange={onCenterChange}
        onUserLocation={onUserLocation}
        fly={fly}
        padding={{ left: state.list ? 400 : 24, right: selected ? 460 : 24, bottom: state.list ? 24 : 270 }}
      />
      <FilterBar
        filters={filters}
        counts={counts}
        sectorCounts={sectorCounts}
        stageCounts={stageCounts}
        listOpen={state.list}
        filtered={filtered}
        onChange={(patch) => setState(patch)}
        onClear={clear}
        onToggleList={() => {
          const opening = !state.list;
          // Phones: the list and the card share the bottom sheet, so opening the list closes the card.
          const phone = window.matchMedia("(max-width: 767px)").matches;
          setState({ list: opening, ...(opening && phone ? { company: null } : {}) });
        }}
      />
      {filtered && visible.length === 0 && !state.list && (
        <div role="status" className="panel absolute left-1/2 top-20 z-20 -translate-x-1/2 md:top-[140px] px-4 py-2.5 text-[14px]">
          No companies match.{" "}
          <button type="button" className="font-medium text-sea underline underline-offset-2" onClick={clear}>
            Clear filters
          </button>
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {visible.length} {visible.length === 1 ? "company" : "companies"} shown
      </p>
      {state.list && (
        <CompanyList
          companies={sorted}
          jobTotals={jobTotals}
          selectedId={selected?.id ?? null}
          sort={state.sort}
          origin={state.sort === "nearest" ? origin : null}
          onSelect={(id) => select(id)}
          onClose={() => setState({ list: false })}
          onClear={clear}
        />
      )}
      {selected && (
        <CompanyCard
          key={selected.id}
          company={selected}
          roles={jobTotals[selected.id] ?? 0}
          events={cardEvents}
          hubName={selected.hubId ? (byId.get(selected.hubId)?.name ?? null) : null}
          residents={residents}
          onClose={() => setState({ company: null })}
        />
      )}
      {/* Phones: featured strip only. Desktop: the full card row (featured first). */}
      <FeaturedRow items={featured} companies={byId} onSelectCompany={(id) => select(id)} className="md:hidden" />
      {!state.list && (
        <BottomCards
          companies={sorted}
          featured={featured}
          byId={byId}
          jobTotals={jobTotals}
          nextEvent={nextEvent}
          selectedId={selected?.id ?? null}
          sort={state.sort}
          onSelect={(id) => select(id)}
          onOpenList={() => setState({ list: true })}
        />
      )}
    </div>
  );
}

function countBy(list: Company[], key: "sector" | "stage"): Record<string, number> {
  const out: Record<string, number> = {};
  for (const c of list) out[c[key]] = (out[c[key]] ?? 0) + 1;
  return out;
}

/** Explorer bound to the live URL (inside Suspense; the static fallback is plain Explorer). */
export function ExplorerLive(props: ExplorerProps) {
  return <Explorer {...props} params={useSearchParams()} />;
}

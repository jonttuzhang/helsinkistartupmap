import { DEFAULT_FILTERS, type Filters, type SortMode } from "./filters";

/** Shareable URL state for the map: /?company=supercell, /?sector=AI&hiring=1 */
export type MapUrlState = Filters & { company: string | null; list: boolean };

type ParamsLike = { get(name: string): string | null };

const SORTS: SortMode[] = ["nearest", "az", "newest"];
const flag = (v: string | null) => v === "1" || v === "true";

export function parseMapState(params: ParamsLike): MapUrlState {
  const sort = params.get("sort") as SortMode | null;
  return {
    q: (params.get("q") ?? "").slice(0, 100),
    sector: params.get("sector") || null,
    stage: params.get("stage") || null,
    hiring: flag(params.get("hiring")),
    events: flag(params.get("events")),
    hub: flag(params.get("hub")),
    cowork: flag(params.get("cowork")),
    sort: sort && SORTS.includes(sort) ? sort : DEFAULT_FILTERS.sort,
    company: params.get("company") || null,
    list: flag(params.get("list")),
  };
}

/** Serialise only non-default values, in a stable order, so URLs stay short and shareable. */
export function serializeMapState(s: MapUrlState): string {
  const p = new URLSearchParams();
  if (s.company) p.set("company", s.company);
  if (s.q) p.set("q", s.q);
  if (s.sector) p.set("sector", s.sector);
  if (s.stage) p.set("stage", s.stage);
  if (s.hiring) p.set("hiring", "1");
  if (s.events) p.set("events", "1");
  if (s.hub) p.set("hub", "1");
  if (s.cowork) p.set("cowork", "1");
  if (s.sort !== DEFAULT_FILTERS.sort) p.set("sort", s.sort);
  if (s.list) p.set("list", "1");
  const str = p.toString();
  return str ? `?${str}` : "";
}

"use client";

import type { Filters, SortMode } from "@/lib/filters";
import { SECTORS, STAGES } from "@/lib/types";
import { ListIcon, MapIcon } from "../icons";
import { Dropdown } from "./Dropdown";

type Counts = { all: number; hiring: number; events: number; hub: number; cowork: number };

export function FilterBar({
  filters,
  counts,
  sectorCounts,
  stageCounts,
  listOpen,
  filtered,
  onChange,
  onClear,
  onToggleList,
}: {
  filters: Filters;
  counts: Counts;
  sectorCounts: Record<string, number>;
  stageCounts: Record<string, number>;
  listOpen: boolean;
  filtered: boolean;
  onChange: (patch: Partial<Filters>) => void;
  onClear: () => void;
  onToggleList: () => void;
}) {
  const toggle = (key: "hiring" | "events" | "hub" | "cowork") => onChange({ [key]: !filters[key] });
  const sortLabels: Record<SortMode, string> = { nearest: "Nearest", az: "A–Z", newest: "Newest" };

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start gap-2 p-3 md:top-[80px] md:px-4">
      <div
        role="toolbar"
        aria-label="Filter companies"
        className="no-scrollbar pointer-events-auto flex min-w-0 flex-1 items-center gap-2 overflow-x-auto pb-1"
      >
        <button type="button" className="chip" aria-pressed={filters.hiring} onClick={() => toggle("hiring")}>
          <span aria-hidden="true" className="size-2 rounded-full bg-tram-bright" />
          Hiring <span className="count">{counts.hiring}</span>
        </button>
        <button type="button" className="chip" aria-pressed={!filtered} onClick={onClear}>
          All <span className="count">{counts.all}</span>
        </button>
        <Dropdown
          label="Stage"
          value={filters.stage}
          onChange={(stage) => onChange({ stage })}
          options={[
            { value: null, label: "All stages" },
            ...STAGES.filter((s) => stageCounts[s]).map((s) => ({ value: s, label: s, count: stageCounts[s] })),
          ]}
        />
        <Dropdown
          label="Sector"
          value={filters.sector}
          onChange={(sector) => onChange({ sector })}
          options={[
            { value: null, label: "All sectors" },
            ...SECTORS.filter((s) => sectorCounts[s]).map((s) => ({ value: s, label: s, count: sectorCounts[s] })),
          ]}
        />
        <button type="button" className="chip" aria-pressed={filters.events} onClick={() => toggle("events")}>
          Has events <span className="count">{counts.events}</span>
        </button>
        <button type="button" className="chip" aria-pressed={filters.hub} onClick={() => toggle("hub")}>
          Hub residents <span className="count">{counts.hub}</span>
        </button>
        <button type="button" className="chip" aria-pressed={filters.cowork} onClick={() => toggle("cowork")}>
          Co-working <span className="count">{counts.cowork}</span>
        </button>
        <Dropdown
          label={`Sort: ${sortLabels[filters.sort]}`}
          neutral
          value={filters.sort}
          onChange={(v) => onChange({ sort: (v ?? "az") as SortMode })}
          options={[
            { value: "nearest", label: "Nearest" },
            { value: "az", label: "A–Z" },
            { value: "newest", label: "Newest" },
          ]}
        />
      </div>
      <button
        type="button"
        onClick={onToggleList}
        aria-pressed={listOpen}
        aria-controls={listOpen ? "company-list" : undefined}
        className="chip pointer-events-auto shrink-0 md:hidden"
      >
        {listOpen ? <MapIcon /> : <ListIcon />}
        <span>{listOpen ? "Map view" : "List view"}</span>
      </button>
    </div>
  );
}

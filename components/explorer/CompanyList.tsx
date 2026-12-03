"use client";

import type { Company } from "@/lib/types";
import { distanceKm, type SortMode } from "@/lib/filters";
import { CompanyLogo } from "../CompanyLogo";
import { CloseIcon } from "../icons";
import { useSwipeToClose } from "@/lib/use-swipe-close";

export function CompanyList({
  companies,
  jobTotals,
  selectedId,
  sort,
  origin,
  onSelect,
  onClose,
  onClear,
}: {
  companies: Company[];
  jobTotals: Record<string, number>;
  selectedId: string | null;
  sort: SortMode;
  origin: { lat: number; lon: number } | null;
  onSelect: (id: string) => void;
  onClose: () => void;
  onClear: () => void;
}) {
  const swipe = useSwipeToClose(onClose);
  return (
    <aside
      id="company-list"
      data-sheet
      aria-label="Company list"
      className="panel pointer-events-auto absolute inset-x-0 bottom-0 z-30 flex max-h-[62%] flex-col rounded-b-none md:inset-x-auto md:bottom-4 md:left-4 md:top-[136px] md:max-h-none md:w-[380px] md:rounded-b-[20px]"
    >
      <div className="flex justify-center pt-2 md:hidden" aria-hidden="true" {...swipe}>
        <div className="h-1 w-10 rounded-full bg-border" />
      </div>
      <div className="flex items-center justify-between px-5 pb-2 pt-2 md:pt-4" {...swipe}>
        <h2 className="text-[15px] font-semibold" aria-live="polite">
          {companies.length} {companies.length === 1 ? "company" : "companies"}
        </h2>
        <button type="button" className="icon-btn -mr-2" onClick={onClose} aria-label="Close list">
          <CloseIcon />
        </button>
      </div>
      {companies.length === 0 ? (
        <div className="px-5 pb-6 text-[15px] text-muted">
          No companies match these filters.{" "}
          <button type="button" className="font-medium text-sea underline underline-offset-2" onClick={onClear}>
            Clear filters
          </button>
        </div>
      ) : (
        <ul className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          {companies.map((c) => {
            const roles = jobTotals[c.id] ?? 0;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => onSelect(c.id)}
                  aria-current={c.id === selectedId ? "true" : undefined}
                  data-testid="company-row"
                  className="flex w-full items-start gap-3 rounded-2xl p-3 text-left transition-colors hover:bg-surface-2 aria-[current=true]:bg-surface-2"
                >
                  <CompanyLogo company={c} size={44} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[15px] font-semibold">{c.name}</span>
                      {sort === "nearest" && origin && (
                        <span className="shrink-0 text-xs tabular-nums text-muted">{formatKm(distanceKm(origin, c))}</span>
                      )}
                    </span>
                    <span className="block text-[13px] text-muted">
                      {c.isHub ? "Startup hub" : `${c.sector} · ${c.stage}`}
                      {c.founded ? ` · ${c.founded}` : ""}
                    </span>
                    <span className="mt-1 line-clamp-2 block text-[13px] leading-snug text-muted">{c.description}</span>
                    {roles > 0 && (
                      <span className="tag tag-green mt-2">
                        {roles} open {roles === 1 ? "role" : "roles"}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}

function formatKm(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}

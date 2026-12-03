"use client";

import { useEffect, useRef, useState } from "react";
import type { Company, Featured } from "@/lib/types";
import type { SortMode } from "@/lib/filters";
import { formatShortDate } from "@/lib/events";
import { CompanyLogo } from "../CompanyLogo";
import { ExternalIcon, ListIcon } from "../icons";

const SORT_LABEL: Record<SortMode, string> = { nearest: "nearest first", az: "A–Z", newest: "newest first" };
const CARD_W = 320;
const GAP = 12;

/**
 * Desktop: a row of company cards along the bottom of the map, in the current sort order
 * (nearest to the map centre by default). Real featured placements come first, labelled.
 */
export function BottomCards({
  companies,
  featured,
  byId,
  jobTotals,
  nextEvent,
  selectedId,
  sort,
  onSelect,
  onOpenList,
}: {
  companies: Company[];
  featured: Featured[];
  byId: Map<string, Company>;
  jobTotals: Record<string, number>;
  nextEvent: Map<string, string>;
  selectedId: string | null;
  sort: SortMode;
  onSelect: (id: string) => void;
  onOpenList: () => void;
}) {
  const rowRef = useRef<HTMLUListElement>(null);
  const [first, setFirst] = useState(0);
  const [perView, setPerView] = useState(4);
  const total = featured.length + companies.length;

  // Track which cards are in view for the "1–4 of 54" counter.
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const update = () => {
      setFirst(Math.round(row.scrollLeft / (CARD_W + GAP)));
      setPerView(Math.max(1, Math.floor((row.clientWidth + GAP) / (CARD_W + GAP))));
    };
    update();
    row.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      row.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  // New order (filters, sort, map moved): start from the first card again.
  const orderKey = companies.map((c) => c.id).join(",");
  useEffect(() => {
    rowRef.current?.scrollTo({ left: 0 });
  }, [orderKey]);

  // Bring the selected company's card into view.
  useEffect(() => {
    if (!selectedId) return;
    const el = rowRef.current?.querySelector<HTMLElement>(`[data-card="${CSS.escape(selectedId)}"]`);
    el?.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
  }, [selectedId]);

  const page = (dir: 1 | -1) => rowRef.current?.scrollBy({ left: dir * perView * (CARD_W + GAP), behavior: "smooth" });
  const shownTo = Math.min(total, first + perView);

  return (
    <section aria-label="Companies on the map" className="pointer-events-none absolute inset-x-0 bottom-0 z-10 px-3 pb-3 md:px-4 md:pb-4">
      <div className="mb-2 flex items-end justify-between gap-3">
        <div className="pointer-events-auto flex items-center gap-2">
          <p className="rounded-full bg-overlay px-3 py-1.5 text-[13px] font-semibold shadow-float backdrop-blur" aria-live="polite">
            {companies.length} {companies.length === 1 ? "company" : "companies"} · {SORT_LABEL[sort]}
          </p>
          {/* Phones have List view in the chip row already. */}
          <button type="button" className="chip hidden h-9 md:inline-flex" onClick={onOpenList}>
            <ListIcon /> List view
          </button>
        </div>
        {total > 0 && (
          <div className="pointer-events-auto hidden items-center gap-1 rounded-full bg-overlay md:flex px-2 py-1 text-[13px] font-medium tabular-nums shadow-float backdrop-blur">
            <span className="px-1">
              {first + 1}–{shownTo} of {total}
            </span>
            <button type="button" className="icon-btn size-8" onClick={() => page(-1)} disabled={first === 0} aria-label="Previous companies">
              ‹
            </button>
            <button type="button" className="icon-btn size-8" onClick={() => page(1)} disabled={shownTo >= total} aria-label="Next companies">
              ›
            </button>
          </div>
        )}
      </div>
      <ul ref={rowRef} className="no-scrollbar pointer-events-auto flex snap-x gap-3 overflow-x-auto scroll-smooth pb-1" data-testid="bottom-cards">
        {featured.map((f) => {
          const c = f.companyId ? byId.get(f.companyId) : undefined;
          return (
            <li key={`f-${f.id}`} className="w-[82vw] max-w-[300px] flex-none snap-start md:w-[320px] md:max-w-none">
              <article className="flex h-[168px] flex-col md:h-[196px] rounded-2xl border border-border bg-text p-4 text-surface shadow-float">
                <div className="flex items-center gap-3">
                  {c ? <CompanyLogo company={c} size={44} /> : null}
                  <h3 className="truncate text-[17px] font-semibold">{f.title}</h3>
                </div>
                <p className="mt-3 line-clamp-3 text-[14px] leading-snug opacity-85">{f.blurb}</p>
                <div className="mt-auto flex items-center justify-between">
                  <span className="rounded-md bg-tram-bright px-2 py-0.5 text-[12px] font-semibold text-white">Featured</span>
                  <a href={f.url} target="_blank" rel="noopener sponsored" className="inline-flex items-center gap-1 text-[14px] font-semibold underline-offset-2 hover:underline">
                    Visit site <ExternalIcon />
                  </a>
                </div>
              </article>
            </li>
          );
        })}
        {companies.map((c) => {
          const roles = jobTotals[c.id] ?? 0;
          const ev = nextEvent.get(c.id);
          return (
            <li key={c.id} data-card={c.id} className="w-[82vw] max-w-[300px] flex-none snap-start md:w-[320px] md:max-w-none">
              <article
                className={`relative flex h-[168px] flex-col md:h-[196px] rounded-2xl border bg-surface p-4 shadow-float transition-colors hover:border-[color-mix(in_srgb,var(--text)_25%,var(--border))] ${
                  c.id === selectedId ? "border-text" : "border-border"
                }`}
              >
                <div className="flex items-center gap-3">
                  <CompanyLogo company={c} size={44} />
                  <div className="min-w-0">
                    <h3 className="truncate text-[17px] font-semibold leading-tight">
                      {/* The whole card selects the company; this button is its accessible control. */}
                      <button type="button" onClick={() => onSelect(c.id)} className="text-left after:absolute after:inset-0 after:rounded-2xl after:content-['']">
                        {c.name}
                      </button>
                    </h3>
                    <p className="truncate text-[13px] text-muted">{c.isHub ? "Startup hub" : `${c.stage} · ${c.sector}`}</p>
                  </div>
                </div>
                <p className="mt-3 line-clamp-2 text-[14px] leading-snug text-muted md:line-clamp-3">{c.description}</p>
                <div className="mt-auto flex items-center justify-between gap-2 text-[13px]">
                  <span className="truncate">
                    {roles > 0 ? (
                      <span className="inline-flex items-center gap-1.5 font-medium text-tram">
                        <span className="size-2 rounded-full bg-tram-bright" aria-hidden="true" />
                        {roles} open {roles === 1 ? "role" : "roles"}
                      </span>
                    ) : ev ? (
                      <span className="inline-flex items-center gap-1.5 text-muted">
                        <span className="size-2 rounded-sm bg-sea" aria-hidden="true" />
                        Next event {formatShortDate(ev)}
                      </span>
                    ) : null}
                  </span>
                  {c.website && (
                    <a
                      href={c.website}
                      target="_blank"
                      rel="noopener"
                      className="relative z-[1] inline-flex shrink-0 items-center gap-1 font-semibold text-sea hover:underline"
                    >
                      Visit site <ExternalIcon />
                      <span className="sr-only"> of {c.name} (opens in a new tab)</span>
                    </a>
                  )}
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

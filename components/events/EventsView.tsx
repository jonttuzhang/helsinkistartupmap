"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { StartupEvent } from "@/lib/types";
import { formatEventDate, groupEventsByDate } from "@/lib/events";
import { eventTypes, filterEvents, monthLabel } from "@/lib/events-view";
import { googleCalendarUrl } from "@/lib/ics";
import { useSearchParams } from "next/navigation";
import { NO_PARAMS, replaceParams as replace, type ParamsLike } from "@/lib/use-url";
import { CalendarIcon, ExternalIcon, PinIcon } from "../icons";
import { useScrollActiveChip } from "@/lib/use-scroll-active";

export function EventsView({
  events,
  companies,
  params = NO_PARAMS,
}: {
  events: StartupEvent[];
  companies: { id: string; name: string }[];
  params?: ParamsLike;
}) {
  const q = params.get("q") ?? "";
  const type = params.get("type");
  const free = params.get("free") === "1";
  const names = useMemo(() => new Map(companies.map((c) => [c.id, c.name])), [companies]);
  const types = useMemo(() => eventTypes(events), [events]);
  const filtered = useMemo(() => filterEvents(events, { q, type, free }), [events, q, type, free]);
  const groups = useMemo(() => groupEventsByDate(filtered), [filtered]);
  const chipsRef = useScrollActiveChip<HTMLDivElement>(`${type}|${free}`);

  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-8 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Startup events</h1>
          <p className="mt-2 text-[15px] text-muted">
            {events.length} upcoming meetups, workshops and pitch nights in the Helsinki area.
          </p>
        </div>
        <a href="/api/ics/all" className="btn-secondary" download>
          <CalendarIcon /> Add all to calendar
        </a>
      </header>

      <div ref={chipsRef} className="no-scrollbar relative -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filter events">
        <button type="button" className="chip" aria-pressed={!type && !free} onClick={() => replace({ type: null, free: null })}>
          All <span className="count">{events.length}</span>
        </button>
        <button type="button" className="chip" aria-pressed={free} onClick={() => replace({ free: free ? null : "1" })}>
          Free <span className="count">{events.filter((e) => e.free).length}</span>
        </button>
        {types.map((t) => (
          <button
            key={t.type}
            type="button"
            className="chip"
            aria-pressed={type === t.type}
            onClick={() => replace({ type: type === t.type ? null : t.type })}
          >
            {t.type} <span className="count">{t.count}</span>
          </button>
        ))}
      </div>

      <p className="sr-only" aria-live="polite">
        {filtered.length} events shown
      </p>

      {groups.length === 0 ? (
        <div className="mt-10 text-[15px] text-muted">
          No events match.{" "}
          <button
            type="button"
            className="font-medium text-sea underline underline-offset-2"
            onClick={() => replace({ q: null, type: null, free: null })}
          >
            Show all events
          </button>
        </div>
      ) : (
        <div className="mt-4">
          {groups.map((g, i) => {
            const showMonth = i === 0 || groups[i - 1]!.date.slice(0, 7) !== g.date.slice(0, 7);
            return (
              <div key={g.date}>
                {showMonth && (
                  <h2 className="mb-2 mt-8 text-[13px] font-semibold uppercase tracking-wide text-muted">{monthLabel(g.date)}</h2>
                )}
                <section aria-label={formatEventDate(g.date)} className="mb-3">
                  <h3 className="sticky top-[6.5rem] z-10 -mx-1 bg-bg/95 px-1 py-2 text-[15px] font-semibold backdrop-blur md:top-14">
                    {formatEventDate(g.date, { year: false })}
                  </h3>
                  <ul className="space-y-2">
                    {g.events.map((e) => (
                      <li key={e.id} className="panel p-4 sm:p-5" data-testid="event">
                        <div className="flex items-start gap-4">
                          <div className="w-12 shrink-0 pt-0.5 text-[14px] font-semibold tabular-nums text-muted">{e.time ?? "All day"}</div>
                          <div className="min-w-0 flex-1">
                            <a href={e.url} target="_blank" rel="noopener" className="group inline">
                              <span className="text-[16px] font-semibold leading-snug group-hover:underline">{e.title}</span>
                              <ExternalIcon className="ml-1 inline align-[-2px] text-muted" />
                              <span className="sr-only"> (opens event page)</span>
                            </a>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              <span className="tag">{e.type}</span>
                              {e.free && <span className="tag tag-green">Free</span>}
                            </div>
                            <p className="mt-2 flex items-center gap-1 text-[13px] text-muted">
                              <PinIcon className="size-3.5 shrink-0" />
                              {e.venue}
                              {e.organizer && <> · by {e.organizer}</>}
                            </p>
                            {e.companyIds.length > 0 && (
                              <p className="mt-2 flex flex-wrap gap-1.5">
                                {e.companyIds.map((id) => (
                                  <Link key={id} href={`/?company=${id}`} className="tag tag-blue hover:underline">
                                    {names.get(id) ?? id} on the map
                                  </Link>
                                ))}
                              </p>
                            )}
                            <div className="mt-3 flex flex-wrap gap-2">
                              <a href={`/api/ics/${encodeURIComponent(e.id)}`} download className="btn-secondary h-9 px-3 text-[13px]">
                                <CalendarIcon /> Add to calendar
                              </a>
                              <a
                                href={googleCalendarUrl(e)}
                                target="_blank"
                                rel="noopener"
                                className="inline-flex h-9 items-center px-2 text-[13px] font-medium text-muted hover:text-text"
                              >
                                Google Calendar
                              </a>
                            </div>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            );
          })}
        </div>
      )}
      <p className="mt-10 text-[13px] text-muted">
        Event listings via <a href="https://foundercal.com" className="underline underline-offset-2" target="_blank" rel="noopener">foundercal</a> and organisers. Times are Helsinki time; check the event page before you go.
      </p>
    </div>
  );
}

/** EventsView bound to the live URL (rendered inside Suspense; the static fallback is plain EventsView). */
export function EventsViewLive(props: Omit<React.ComponentProps<typeof EventsView>, "params">) {
  return <EventsView {...props} params={useSearchParams()} />;
}

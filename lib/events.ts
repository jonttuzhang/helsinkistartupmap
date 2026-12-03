import type { Company, StartupEvent } from "./types";
import { fold, slugify } from "./text";

/** Shape of seed/events.json rows. */
export type SeedEvent = {
  date: string;
  time: string;
  title: string;
  type: string;
  venue: string;
  org: string;
  free: boolean;
  url: string;
};

export function eventId(date: string, title: string): string {
  return `${date}-${slugify(title)}`;
}

export function eventsFromSeed(rows: SeedEvent[], companies: Company[]): StartupEvent[] {
  const events: StartupEvent[] = rows.map((r) => ({
    id: eventId(r.date, r.title),
    date: r.date,
    time: r.time || null,
    title: r.title,
    type: r.type,
    venue: r.venue,
    organizer: r.org,
    free: r.free,
    url: r.url,
    companyIds: [],
  }));
  return linkEventsToCompanies(events, companies);
}

const MIN_MATCH = 4;

/**
 * True when a venue/organiser string refers to the company: the folded strings are
 * equal, or one starts with the other at a word boundary ("Epicenter" ↔ "Epicenter Helsinki",
 * "Viima, Espoo" ↔ "Viima"). Very short names are ignored to avoid false matches.
 */
export function namesMatch(place: string, companyName: string): boolean {
  const a = fold(place).replace(/[,–-]/g, " ").replace(/\s+/g, " ").trim();
  const b = fold(companyName).replace(/[,–-]/g, " ").replace(/\s+/g, " ").trim();
  if (a.length < MIN_MATCH || b.length < MIN_MATCH) return false;
  if (a === b) return true;
  return a.startsWith(`${b} `) || b.startsWith(`${a} `);
}

export function linkEventsToCompanies(events: StartupEvent[], companies: Company[]): StartupEvent[] {
  return events.map((e) => {
    const ids = companies
      .filter((c) => namesMatch(e.venue, c.name) || (e.organizer && namesMatch(e.organizer, c.name)))
      .map((c) => c.id);
    return { ...e, companyIds: Array.from(new Set([...e.companyIds, ...ids])) };
  });
}

/** Today's date in Helsinki as YYYY-MM-DD. */
export function helsinkiToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Helsinki" }).format(now);
}

export function upcomingEvents(events: StartupEvent[], today: string): StartupEvent[] {
  return events
    .filter((e) => e.date >= today)
    .sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")));
}

export function groupEventsByDate(events: StartupEvent[]): { date: string; events: StartupEvent[] }[] {
  const groups = new Map<string, StartupEvent[]>();
  for (const e of events) groups.set(e.date, [...(groups.get(e.date) ?? []), e]);
  return Array.from(groups, ([date, evs]) => ({ date, events: evs }));
}

/** "2026-12-04" → "Friday 4 December 2026" (dates are calendar dates, so format in UTC). */
export function formatEventDate(date: string, opts: { year?: boolean } = {}): string {
  // Built from parts: ICU versions disagree on the comma after the weekday.
  const parts = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).formatToParts(new Date(`${date}T12:00:00Z`));
  const get = (t: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === t)?.value ?? "";
  const base = `${get("weekday")} ${get("day")} ${get("month")}`;
  return opts.year === false ? base : `${base} ${get("year")}`;
}

/** "2026-12-04" → "Fri 4 Dec". */
export function formatShortDate(date: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).formatToParts(
    new Date(`${date}T12:00:00Z`),
  );
  const get = (t: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("weekday")} ${get("day")} ${get("month")}`;
}

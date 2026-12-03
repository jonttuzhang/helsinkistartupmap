import type { StartupEvent } from "./types";
import { fold } from "./text";

export function filterEvents(events: StartupEvent[], opts: { q?: string; type?: string | null; free?: boolean }): StartupEvent[] {
  const words = fold(opts.q ?? "").split(" ").filter(Boolean);
  return events.filter((e) => {
    if (opts.type && e.type !== opts.type) return false;
    if (opts.free && !e.free) return false;
    if (!words.length) return true;
    const hay = fold([e.title, e.type, e.venue, e.organizer].join(" "));
    return words.every((w) => hay.includes(w));
  });
}

export function eventTypes(events: StartupEvent[]): { type: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const e of events) counts.set(e.type, (counts.get(e.type) ?? 0) + 1);
  return Array.from(counts, ([type, count]) => ({ type, count })).sort((a, b) => a.type.localeCompare(b.type));
}

/** "2026-12" → "December 2026" for month headings. */
export function monthLabel(date: string): string {
  return new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${date.slice(0, 7)}-15T12:00:00Z`),
  );
}

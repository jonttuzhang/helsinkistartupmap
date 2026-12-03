import type { StartupEvent } from "./types";

/**
 * Minimal RFC 5545 calendar file for one or more events.
 * Times are Helsinki wall-clock times, written with TZID=Europe/Helsinki plus a VTIMEZONE block,
 * so calendars show the right time whatever the viewer's zone. The seed has no end times,
 * so timed events last DEFAULT_DURATION_MIN; events without a time are all-day.
 */

export const DEFAULT_DURATION_MIN = 120;
const CRLF = "\r\n";

const VTIMEZONE = [
  "BEGIN:VTIMEZONE",
  "TZID:Europe/Helsinki",
  "BEGIN:STANDARD",
  "DTSTART:19701025T040000",
  "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
  "TZOFFSETFROM:+0300",
  "TZOFFSETTO:+0200",
  "TZNAME:EET",
  "END:STANDARD",
  "BEGIN:DAYLIGHT",
  "DTSTART:19700329T030000",
  "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
  "TZOFFSETFROM:+0200",
  "TZOFFSETTO:+0300",
  "TZNAME:EEST",
  "END:DAYLIGHT",
  "END:VTIMEZONE",
];

/** Escape TEXT values: backslash, semicolon, comma and newlines. */
export function escapeText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Fold lines longer than 75 octets (UTF-8), never splitting a character. */
export function foldLine(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out: string[] = [];
  let cur = "";
  let curBytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    const limit = out.length === 0 ? 75 : 74; // continuation lines start with a space
    if (curBytes + b > limit) {
      out.push(cur);
      cur = "";
      curBytes = 0;
    }
    cur += ch;
    curBytes += b;
  }
  out.push(cur);
  return out.join(`${CRLF} `);
}

const pad = (n: number) => String(n).padStart(2, "0");

/** "2026-12-04" + "17:30" + minutes → "20261204T193000", as wall-clock arithmetic. */
export function localStamp(date: string, time: string, addMinutes = 0): string {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const [hh, mm] = time.split(":").map(Number) as [number, number];
  const t = new Date(Date.UTC(y, m - 1, d, hh, mm + addMinutes));
  return `${t.getUTCFullYear()}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}T${pad(t.getUTCHours())}${pad(t.getUTCMinutes())}00`;
}

function dateStamp(date: string, addDays = 0): string {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const t = new Date(Date.UTC(y, m - 1, d + addDays));
  return `${t.getUTCFullYear()}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}`;
}

function utcStamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

export function buildIcs(events: StartupEvent[], opts: { now?: Date; domain?: string } = {}): string {
  const now = opts.now ?? new Date();
  const domain = opts.domain ?? "helsinkistartupmap.fi";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Helsinki Startup Map//Events//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...(events.some((e) => e.time) ? VTIMEZONE : []),
  ];
  for (const e of events) {
    const location = e.venue && e.venue !== "Venue on event page" ? e.venue : "";
    const description = [e.organizer ? `Organiser: ${e.organizer}` : "", e.free ? "Free" : "", `Details: ${e.url}`]
      .filter(Boolean)
      .join("\n");
    lines.push(
      "BEGIN:VEVENT",
      `UID:${e.id}@${domain}`,
      `DTSTAMP:${utcStamp(now)}`,
      ...(e.time
        ? [
            `DTSTART;TZID=Europe/Helsinki:${localStamp(e.date, e.time)}`,
            `DTEND;TZID=Europe/Helsinki:${localStamp(e.date, e.time, DEFAULT_DURATION_MIN)}`,
          ]
        : [`DTSTART;VALUE=DATE:${dateStamp(e.date)}`, `DTEND;VALUE=DATE:${dateStamp(e.date, 1)}`]),
      `SUMMARY:${escapeText(e.title)}`,
      ...(location ? [`LOCATION:${escapeText(location)}`] : []),
      `DESCRIPTION:${escapeText(description)}`,
      `URL:${e.url}`,
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(foldLine).join(CRLF) + CRLF;
}

/** Google Calendar "add event" link, as a no-download alternative. */
export function googleCalendarUrl(e: StartupEvent): string {
  const p = new URLSearchParams({ action: "TEMPLATE", text: e.title, details: e.url, ctz: "Europe/Helsinki" });
  if (e.time) p.set("dates", `${localStamp(e.date, e.time)}/${localStamp(e.date, e.time, DEFAULT_DURATION_MIN)}`);
  else p.set("dates", `${dateStamp(e.date)}/${dateStamp(e.date, 1)}`);
  if (e.venue && e.venue !== "Venue on event page") p.set("location", e.venue);
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

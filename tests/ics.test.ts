import { describe, expect, it } from "vitest";
import { buildIcs, escapeText, foldLine, googleCalendarUrl, localStamp } from "@/lib/ics";
import type { StartupEvent } from "@/lib/types";
import { loadSeedData } from "@/lib/data/seed";

const ev: StartupEvent = {
  id: "2026-12-07-epicenter-ai-campfire-vibe-coding",
  date: "2026-12-07",
  time: "17:00",
  title: "Epicenter AI Campfire: vibe coding",
  type: "Hackathon",
  venue: "Epicenter Helsinki",
  organizer: "Epicenter",
  free: true,
  url: "https://foundercal.com/events/epicenter-ai-campfire-vibe-coding-7-december-2026-helsinki-EDzumoG4DNVEgiT",
  companyIds: ["epicenter"],
};
const now = new Date("2026-12-03T12:00:00Z");

describe("ICS generator", () => {
  const ics = buildIcs([ev], { now });
  const unfolded = ics.replace(/\r\n /g, "");

  it("uses CRLF line endings and wraps a VEVENT in a VCALENDAR", () => {
    expect(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics.split("\r\n").every((l) => !l.includes("\n"))).toBe(true);
  });

  it("writes Helsinki local times with a 2 hour default duration", () => {
    expect(unfolded).toContain("DTSTART;TZID=Europe/Helsinki:20261207T170000");
    expect(unfolded).toContain("DTEND;TZID=Europe/Helsinki:20261207T190000");
    expect(unfolded).toContain("BEGIN:VTIMEZONE");
    expect(unfolded).toContain("DTSTAMP:20261203T120000Z");
  });

  it("escapes text and includes location, url and a stable uid", () => {
    expect(unfolded).toContain("SUMMARY:Epicenter AI Campfire: vibe coding");
    expect(unfolded).toContain("LOCATION:Epicenter Helsinki");
    expect(unfolded).toContain(`UID:${ev.id}@helsinkistartupmap.fi`);
    expect(unfolded).toContain(`URL:${ev.url}`);
    expect(unfolded).toContain("DESCRIPTION:Organiser: Epicenter\\nFree\\nDetails: ");
  });

  it("folds long lines at 75 octets", () => {
    for (const line of ics.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });

  it("makes untimed events all-day and drops placeholder venues", () => {
    const allDay = buildIcs([{ ...ev, time: null, venue: "Venue on event page" }], { now });
    expect(allDay).toContain("DTSTART;VALUE=DATE:20261207");
    expect(allDay).toContain("DTEND;VALUE=DATE:20261208");
    expect(allDay).not.toContain("LOCATION:");
    expect(allDay).not.toContain("VTIMEZONE");
  });

  it("handles events that run past midnight and month ends", () => {
    expect(localStamp("2026-12-31", "23:00", 120)).toBe("20270101T010000");
  });

  it("builds a file for every seed event", () => {
    const all = buildIcs(loadSeedData().events, { now });
    expect(all.match(/BEGIN:VEVENT/g)).toHaveLength(25);
  });
});

describe("text helpers", () => {
  it("escapes special characters", () => {
    expect(escapeText("a,b;c\\d\ne")).toBe("a\\,b\\;c\\\\d\\ne");
  });
  it("does not split multi-byte characters when folding", () => {
    const folded = foldLine("SUMMARY:" + "ä".repeat(60));
    expect(folded.replace(/\r\n /g, "")).toBe("SUMMARY:" + "ä".repeat(60));
    for (const l of folded.split("\r\n")) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
  });
  it("builds a Google Calendar link", () => {
    const u = new URL(googleCalendarUrl(ev));
    expect(u.searchParams.get("dates")).toBe("20261207T170000/20261207T190000");
    expect(u.searchParams.get("ctz")).toBe("Europe/Helsinki");
  });
});

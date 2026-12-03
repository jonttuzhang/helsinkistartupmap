import type { StartupEvent } from "./types";

/** Helsinki's UTC offset on a date, e.g. "+02:00" in winter, "+03:00" in summer. */
export function helsinkiOffset(date: string, time = "12:00"): string {
  // Use noon UTC of that day: DST switches happen at night, so this is the right side of it.
  const d = new Date(`${date}T${time}:00Z`);
  const name = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Helsinki", timeZoneName: "longOffset" })
    .formatToParts(d)
    .find((p) => p.type === "timeZoneName")?.value; // "GMT+02:00"
  return name?.replace("GMT", "") || "+02:00";
}

/** schema.org Event objects. Only facts we have; venues without an address get a name only. */
export function eventsJsonLd(events: StartupEvent[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: events.map((e, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Event",
        name: e.title,
        startDate: e.time ? `${e.date}T${e.time}:00${helsinkiOffset(e.date, e.time)}` : e.date,
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        eventStatus: "https://schema.org/EventScheduled",
        isAccessibleForFree: e.free,
        url: e.url,
        location: {
          "@type": "Place",
          name: e.venue === "Venue on event page" ? "Helsinki" : e.venue,
          address: { "@type": "PostalAddress", addressLocality: /espoo/i.test(e.venue) ? "Espoo" : "Helsinki", addressCountry: "FI" },
        },
        ...(e.organizer ? { organizer: { "@type": "Organization", name: e.organizer } } : {}),
      },
    })),
  };
}

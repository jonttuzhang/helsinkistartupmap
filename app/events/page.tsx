import type { Metadata } from "next";
import { Suspense } from "react";
import { getSiteData } from "@/lib/data";
import { helsinkiToday, upcomingEvents } from "@/lib/events";
import { EventsView, EventsViewLive } from "@/components/events/EventsView";
import { eventsJsonLd } from "@/lib/events-jsonld";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Startup events in Helsinki",
  description: "Upcoming startup meetups, workshops, pitch nights and conferences in Helsinki and Espoo.",
  alternates: { canonical: "/events" },
};

export default async function EventsPage() {
  const data = await getSiteData();
  const events = upcomingEvents(data.events, helsinkiToday());
  const ids = new Set(events.flatMap((e) => e.companyIds));
  const companies = data.companies.filter((c) => ids.has(c.id)).map((c) => ({ id: c.id, name: c.name }));
  return (
    <>
      <script
        type="application/ld+json"
        // Escaped so no value can close the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(eventsJsonLd(events)).replace(/</g, "\\u003c") }}
      />
      <Suspense fallback={<EventsView events={events} companies={companies} />}>
        <EventsViewLive events={events} companies={companies} />
      </Suspense>
    </>
  );
}

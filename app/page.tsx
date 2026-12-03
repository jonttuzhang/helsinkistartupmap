import { Suspense } from "react";
import { getSiteData } from "@/lib/data";
import { helsinkiToday, upcomingEvents } from "@/lib/events";
import { config } from "@/lib/config";
import { Explorer, ExplorerLive } from "@/components/explorer/Explorer";

export const revalidate = 300;

export default async function Home() {
  const data = await getSiteData();
  const events = upcomingEvents(data.events, helsinkiToday());
  const props = { companies: data.companies, jobTotals: data.jobTotals, events, featured: data.featured };
  return (
    <div className="relative h-[calc(100dvh-6.5rem)] overflow-hidden bg-surface-2 md:h-[calc(100dvh-3.5rem)]">
      <Suspense fallback={<Explorer {...props} />}>
        <ExplorerLive {...props} />
      </Suspense>
      {/* Required OpenStreetMap / OpenFreeMap credit. Server-rendered so it is there before the map. */}
      <div
        className="map-attribution pointer-events-auto absolute bottom-0 right-0 z-[5] max-w-[75%] truncate rounded-tl-lg bg-overlay px-2 py-0.5 text-[10px] leading-4 text-muted"
        // Trusted config value (env or default), not user input.
        dangerouslySetInnerHTML={{ __html: config.mapAttribution }}
      />
    </div>
  );
}

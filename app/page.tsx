import { Suspense } from "react";
import { getSiteData } from "@/lib/data";
import { helsinkiToday, upcomingEvents } from "@/lib/events";
import { Explorer } from "@/components/explorer/Explorer";

export const revalidate = 300;

export default async function Home() {
  const data = await getSiteData();
  const events = upcomingEvents(data.events, helsinkiToday());
  return (
    <Suspense fallback={<div className="h-[calc(100dvh-6.5rem)] bg-surface-2 md:h-[calc(100dvh-3.5rem)]" />}>
      <Explorer companies={data.companies} jobTotals={data.jobTotals} events={events} featured={data.featured} />
    </Suspense>
  );
}

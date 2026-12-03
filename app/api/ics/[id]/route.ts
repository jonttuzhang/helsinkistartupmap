import { getSiteData } from "@/lib/data";
import { buildIcs } from "@/lib/ics";
import { config } from "@/lib/config";
import { helsinkiToday } from "@/lib/events";

export const revalidate = 300;

/** GET /api/ics/{event id} → a downloadable .ics file. "all" returns every upcoming event. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const { events } = await getSiteData();
  const today = helsinkiToday(); // event dates are Helsinki calendar dates
  const selected = id === "all" ? events.filter((e) => e.date >= today) : events.filter((e) => e.id === id);
  if (selected.length === 0) return new Response("Event not found", { status: 404 });
  const body = buildIcs(selected, { domain: new URL(config.siteUrl).hostname });
  const filename = id === "all" ? "helsinki-startup-events.ics" : `${id}.ics`;
  return new Response(body, {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "public, max-age=300",
    },
  });
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSiteData } from "@/lib/data";
import { config } from "@/lib/config";
import { helsinkiToday, formatEventDate } from "@/lib/events";
import { companyPageData, hslDirectionsUrl, organizationJsonLd } from "@/lib/company-page";
import { displayHost } from "@/lib/text";
import { CompanyLogo } from "@/components/CompanyLogo";
import { BriefcaseIcon, CalendarIcon, ExternalIcon, MapIcon, PinIcon } from "@/components/icons";

export const revalidate = 300;
// New companies approved in admin get a page on first visit.
export const dynamicParams = true;

export async function generateStaticParams() {
  const { companies } = await getSiteData();
  return companies.map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const c = (await getSiteData()).companies.find((x) => x.id === id);
  if (!c) return { title: "Company not found" };
  const what = c.isHub ? "startup hub" : `${c.sector.toLowerCase()} startup`;
  return {
    title: `${c.name}: ${what} in ${/espoo/i.test(c.address) ? "Espoo" : "Helsinki"}`,
    description: c.description,
    alternates: { canonical: `/company/${c.id}` },
    openGraph: { title: c.name, description: c.description, url: `/company/${c.id}` },
  };
}

export default async function CompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const page = companyPageData(await getSiteData(), id, helsinkiToday());
  if (!page) notFound();
  const { company: c, jobs, jobTotal, jobBoard, events, hub, residents, nearby } = page;

  return (
    <article className="mx-auto max-w-3xl px-4 pb-24 pt-6 sm:px-6">
      <script
        type="application/ld+json"
        // JSON.stringify output with </ escaped, so it can't close the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd(c, config.siteUrl)).replace(/</g, "\\u003c") }}
      />
      <nav aria-label="Breadcrumb" className="text-[13px] text-muted">
        <Link href="/" className="hover:text-text">
          Map
        </Link>{" "}
        / <span>{c.name}</span>
      </nav>

      <header className="mt-5 flex items-start gap-5">
        <CompanyLogo company={c} size={72} />
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{c.name}</h1>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {c.isHub ? (
              <span className="tag tag-blue">Startup hub</span>
            ) : (
              <>
                <Link href={`/?stage=${encodeURIComponent(c.stage)}&list=1`} className="tag hover:text-text">
                  {c.stage}
                </Link>
                <Link href={`/?sector=${encodeURIComponent(c.sector)}&list=1`} className="tag hover:text-text">
                  {c.sector}
                </Link>
              </>
            )}
            {c.founded && <span className="tag">Founded {c.founded}</span>}
            {jobTotal > 0 && <span className="tag tag-green">Hiring</span>}
          </div>
        </div>
      </header>

      <p className="mt-6 text-[18px] leading-relaxed">{c.description}</p>
      {!c.verified && <p className="mt-2 text-[13px] text-muted">Stage and description not yet verified by the company.</p>}

      <div className="mt-6 flex flex-wrap gap-2">
        {c.website && (
          <a href={c.website} target="_blank" rel="noopener" className="btn-primary">
            {displayHost(c.website)} <ExternalIcon />
          </a>
        )}
        <Link href={`/?company=${c.id}`} className="btn-secondary">
          <MapIcon /> Show on the map
        </Link>
      </div>

      <section aria-labelledby="loc-h" className="panel mt-8 p-5">
        <h2 id="loc-h" className="text-[13px] font-semibold uppercase tracking-wide text-muted">
          Location
        </h2>
        <p className="mt-2 flex items-start gap-2 text-[15px]">
          <PinIcon className="mt-0.5 shrink-0 text-muted" />
          <span>
            {c.address}
            {hub && (
              <>
                {" "}
                · at{" "}
                <Link href={`/company/${hub.id}`} className="text-sea underline underline-offset-2">
                  {hub.name}
                </Link>
              </>
            )}
          </span>
        </p>
        <a href={hslDirectionsUrl(c)} target="_blank" rel="noopener" className="mt-3 inline-flex items-center gap-1 text-[14px] font-medium text-sea">
          Directions with HSL public transport <ExternalIcon />
        </a>
      </section>

      {jobTotal > 0 && (
        <section aria-labelledby="jobs-h" className="mt-10">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="jobs-h" className="text-xl font-semibold">
              Open roles <span className="text-muted">({jobTotal})</span>
            </h2>
            <Link href={`/jobs?company=${c.id}`} className="text-[14px] font-medium text-sea">
              On the jobs board
            </Link>
          </div>
          <ul className="panel mt-3 divide-y divide-border overflow-hidden">
            {jobs.map((j) => (
              <li key={j.id}>
                <a href={j.url} target="_blank" rel="noopener" className="flex items-start justify-between gap-3 px-5 py-3.5 hover:bg-surface-2">
                  <span>
                    <span className="block text-[15px] font-medium">{j.title}</span>
                    <span className="text-[13px] text-muted">{j.location}</span>
                  </span>
                  <ExternalIcon className="mt-1 shrink-0 text-muted" />
                </a>
              </li>
            ))}
            {jobBoard && jobTotal > jobs.length && (
              <li>
                <a href={jobBoard} target="_blank" rel="noopener" className="flex items-center gap-1 px-5 py-3 text-[14px] font-medium text-sea hover:bg-surface-2">
                  <BriefcaseIcon /> See all {jobTotal} roles <ExternalIcon />
                </a>
              </li>
            )}
          </ul>
        </section>
      )}

      {events.length > 0 && (
        <section aria-labelledby="ev-h" className="mt-10">
          <h2 id="ev-h" className="text-xl font-semibold">
            Upcoming events
          </h2>
          <ul className="panel mt-3 divide-y divide-border overflow-hidden">
            {events.map((e) => (
              <li key={e.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3.5">
                <a href={e.url} target="_blank" rel="noopener" className="min-w-0 hover:underline">
                  <span className="block text-[15px] font-medium">{e.title}</span>
                  <span className="flex items-center gap-1.5 text-[13px] text-muted">
                    <CalendarIcon /> {formatEventDate(e.date)}
                    {e.time ? `, ${e.time}` : ""}
                    {e.free && <span className="tag tag-green">Free</span>}
                  </span>
                </a>
                <a href={`/api/ics/${encodeURIComponent(e.id)}`} download className="btn-secondary h-8 px-3 text-[13px]">
                  Add to calendar
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {residents.length > 0 && (
        <section aria-labelledby="res-h" className="mt-10">
          <h2 id="res-h" className="text-xl font-semibold">
            Based here
          </h2>
          <CompanyGrid companies={residents.map((r) => ({ company: r, km: 0 }))} showDistance={false} />
        </section>
      )}

      <section aria-labelledby="near-h" className="mt-10">
        <h2 id="near-h" className="text-xl font-semibold">
          Nearby
        </h2>
        <CompanyGrid companies={nearby} showDistance />
      </section>
    </article>
  );
}

function CompanyGrid({ companies, showDistance }: { companies: { company: import("@/lib/types").Company; km: number }[]; showDistance: boolean }) {
  return (
    <ul className="mt-3 grid gap-2 sm:grid-cols-2">
      {companies.map(({ company: o, km }) => (
        <li key={o.id}>
          <Link href={`/company/${o.id}`} className="panel flex items-center gap-3 p-3 hover:bg-surface-2">
            <CompanyLogo company={o} size={40} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold">{o.name}</span>
              <span className="block truncate text-[13px] text-muted">{o.isHub ? "Startup hub" : `${o.sector} · ${o.stage}`}</span>
            </span>
            {showDistance && <span className="shrink-0 text-[12px] tabular-nums text-muted">{km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

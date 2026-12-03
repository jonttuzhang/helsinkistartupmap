"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Company, StartupEvent } from "@/lib/types";
import { displayHost } from "@/lib/text";
import { formatEventDate } from "@/lib/events";
import { hslDirectionsUrl } from "@/lib/company-page";
import { CompanyLogo } from "../CompanyLogo";
import { useSwipeToClose } from "@/lib/use-swipe-close";
import { BriefcaseIcon, CalendarIcon, CloseIcon, ExternalIcon, PinIcon } from "../icons";

export function CompanyCard({
  company,
  roles,
  events,
  hubName,
  residents,
  onClose,
}: {
  company: Company;
  roles: number;
  events: StartupEvent[];
  hubName: string | null;
  residents: Company[];
  onClose: () => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const swipe = useSwipeToClose(onClose);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [company.id]);

  const share = async () => {
    const url = `${window.location.origin}/?company=${encodeURIComponent(company.id)}`;
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: company.name, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
      }
    } catch {
      /* user cancelled */
    }
  };

  return (
    <aside
      aria-labelledby="company-card-title"
      data-testid="company-card"
      data-sheet
      className="panel pointer-events-auto absolute inset-x-0 bottom-0 z-40 max-h-[75%] overflow-y-auto rounded-b-none md:inset-x-auto md:bottom-auto md:right-[60px] md:top-[136px] md:max-h-[calc(100%-9.5rem)] md:w-[380px] md:rounded-b-[20px]"
    >
      <div className="flex justify-center pb-1 pt-2 md:hidden" aria-hidden="true" {...swipe}>
        <div className="h-1 w-10 rounded-full bg-border" />
      </div>
      <div className="p-5 pt-3 md:pt-5" {...swipe}>
        <div className="flex items-start gap-4">
          <CompanyLogo company={company} size={56} />
          <div className="min-w-0 flex-1 pt-0.5">
            <h2 id="company-card-title" ref={headingRef} tabIndex={-1} className="text-xl font-semibold tracking-tight outline-none focus-visible:outline-none">
              {company.name}
            </h2>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {company.isHub ? (
                <span className="tag tag-blue">Startup hub</span>
              ) : (
                <>
                  <span className="tag">{company.stage}</span>
                  <span className="tag">{company.sector}</span>
                </>
              )}
              {company.founded && <span className="tag">Founded {company.founded}</span>}
            </div>
          </div>
          <button type="button" onClick={onClose} className="icon-btn -mr-2 -mt-1" aria-label="Close company card">
            <CloseIcon />
          </button>
        </div>

        <p className="mt-4 text-[15px] leading-relaxed">{company.description}</p>
        {!company.verified && (
          <p className="mt-2 text-xs text-muted">Stage and description not yet verified by the company.</p>
        )}

        <dl className="mt-4 space-y-2 text-[14px]">
          <div className="flex items-start gap-2">
            <dt className="sr-only">Address</dt>
            <PinIcon className="mt-0.5 shrink-0 text-muted" />
            <dd>
              {company.address}
              {hubName && <span className="text-muted"> · at {hubName}</span>}
              <a href={hslDirectionsUrl(company)} target="_blank" rel="noopener" className="ml-2 whitespace-nowrap text-[13px] font-medium text-sea">
                HSL directions
              </a>
            </dd>
          </div>
        </dl>

        <div className="mt-5 flex flex-wrap gap-2">
          {company.website && (
            <a href={company.website} target="_blank" rel="noopener" className="btn-primary">
              Visit site <ExternalIcon />
              <span className="sr-only">{displayHost(company.website)} (opens in a new tab)</span>
            </a>
          )}
          {roles > 0 && (
            <Link href={`/jobs?company=${encodeURIComponent(company.id)}`} className="btn-secondary">
              <BriefcaseIcon /> {roles} open {roles === 1 ? "role" : "roles"}
            </Link>
          )}
          <Link href={`/company/${company.id}`} className="btn-secondary">
            Profile
          </Link>
          <button type="button" onClick={share} className="btn-secondary">
            {copied ? "Link copied" : "Share"}
          </button>
        </div>

        {events.length > 0 && (
          <section className="mt-6" aria-labelledby="card-events">
            <h3 id="card-events" className="text-[13px] font-semibold uppercase tracking-wide text-muted">
              Upcoming events
            </h3>
            <ul className="mt-2 divide-y divide-border">
              {events.slice(0, 4).map((e) => (
                <li key={e.id} className="py-2.5">
                  <a href={e.url} target="_blank" rel="noopener" className="group block">
                    <span className="block text-[14px] font-medium group-hover:underline">{e.title}</span>
                    <span className="flex items-center gap-1.5 text-[13px] text-muted">
                      <CalendarIcon /> {formatEventDate(e.date, { year: false })}
                      {e.time ? `, ${e.time}` : ""}
                      {e.free && <span className="tag tag-green ml-1">Free</span>}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            {events.length > 4 && (
              <Link href="/events" className="mt-1 inline-block text-[14px] font-medium text-sea">
                All {events.length} events
              </Link>
            )}
          </section>
        )}

        {residents.length > 0 && (
          <section className="mt-6" aria-labelledby="card-residents">
            <h3 id="card-residents" className="text-[13px] font-semibold uppercase tracking-wide text-muted">
              On the map here
            </h3>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {residents.map((r) => (
                <li key={r.id}>
                  <Link href={`/?company=${r.id}`} className="tag hover:text-text">
                    {r.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </aside>
  );
}

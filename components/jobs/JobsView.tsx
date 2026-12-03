"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { Company, Job } from "@/lib/types";
import { filterJobs, groupJobs, roleCounts } from "@/lib/jobs/view";
import { useSearchParams } from "next/navigation";
import { NO_PARAMS, replaceParams as replace, type ParamsLike } from "@/lib/use-url";
import { CompanyLogo } from "../CompanyLogo";
import { useScrollActiveChip } from "@/lib/use-scroll-active";
import { ExternalIcon, PinIcon } from "../icons";

export function JobsView({
  jobs,
  companies,
  jobTotals,
  jobBoards,
  updatedAt,
  params = NO_PARAMS,
}: {
  params?: ParamsLike;
  jobs: Job[];
  companies: Company[];
  jobTotals: Record<string, number>;
  jobBoards: Record<string, string>;
  updatedAt: string | null;
}) {
  const q = params.get("q") ?? "";
  const companyId = params.get("company");
  const role = params.get("role");
  const byId = useMemo(() => new Map(companies.map((c) => [c.id, c])), [companies]);
  const filtered = useMemo(() => filterJobs(jobs, byId, q, companyId, role), [jobs, byId, q, companyId, role]);
  // Board totals only make sense for the unfiltered list; otherwise count what's shown.
  const groups = useMemo(() => groupJobs(filtered, byId, q || role ? {} : jobTotals), [filtered, byId, q, role, jobTotals]);
  const roles = useMemo(() => roleCounts(filterJobs(jobs, byId, "", companyId)), [jobs, byId, companyId]);
  const rolesRef = useScrollActiveChip<HTMLDivElement>(role);
  const sortedCompanies = useMemo(() => [...companies].sort((a, b) => a.name.localeCompare(b.name, "en")), [companies]);
  const totalRoles = Object.values(jobTotals).reduce((a, b) => a + b, 0);
  const chipsRef = useScrollActiveChip<HTMLDivElement>(companyId);

  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-8 sm:px-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Startup jobs</h1>
        <p className="mt-2 text-[15px] text-muted">
          {totalRoles} open roles at {companies.length} Helsinki-area startups, from their own job boards.
          {updatedAt && <> Updated {formatUpdated(updatedAt)}.</>}
        </p>
      </header>

      <div ref={chipsRef} className="no-scrollbar relative -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filter by company">
        <button type="button" className="chip" aria-pressed={!companyId} onClick={() => replace({ company: null })}>
          All companies
        </button>
        {sortedCompanies.map((c) => (
          <button
            key={c.id}
            type="button"
            className="chip"
            aria-pressed={companyId === c.id}
            onClick={() => replace({ company: companyId === c.id ? null : c.id })}
          >
            {c.name} <span className="count">{jobTotals[c.id] ?? 0}</span>
          </button>
        ))}
      </div>

      <div
        ref={rolesRef}
        className="no-scrollbar relative -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
        role="group"
        aria-label="Filter by role"
      >
        <button type="button" className="chip" aria-pressed={!role} onClick={() => replace({ role: null })}>
          All roles
        </button>
        {roles.map((r) => (
          <button
            key={r.role}
            type="button"
            className="chip"
            aria-pressed={role === r.role}
            onClick={() => replace({ role: role === r.role ? null : r.role })}
          >
            {r.role} <span className="count">{r.count}</span>
          </button>
        ))}
      </div>
      <p className="mt-2 text-[12px] text-muted">Role groups are guessed from job titles.</p>

      <p className="sr-only" aria-live="polite">
        {filtered.length} roles shown
      </p>

      {groups.length === 0 ? (
        <div className="mt-10 text-[15px] text-muted">
          No roles match{q ? ` “${q}”` : ""}.{" "}
          <button type="button" className="font-medium text-sea underline underline-offset-2" onClick={() => replace({ q: null, company: null, role: null })}>
            Show all roles
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {groups.map((g) => (
            <section key={g.company.id} aria-labelledby={`jobs-${g.company.id}`} className="panel overflow-hidden" data-testid="job-group">
              <div className="flex items-center gap-3 border-b border-border px-5 py-4">
                <CompanyLogo company={g.company} size={40} />
                <div className="min-w-0 flex-1">
                  <h2 id={`jobs-${g.company.id}`} className="truncate text-[17px] font-semibold">
                    <Link href={`/?company=${g.company.id}`} className="hover:underline">
                      {g.company.name}
                    </Link>
                  </h2>
                  <p className="text-[13px] text-muted">
                    {g.company.sector} · {g.total} open {g.total === 1 ? "role" : "roles"}
                  </p>
                </div>
              </div>
              <ul className="divide-y divide-border">
                {g.jobs.map((j) => (
                  <li key={j.id}>
                    <a
                      href={j.url}
                      target="_blank"
                      rel="noopener"
                      className="group flex items-start justify-between gap-3 px-5 py-3.5 hover:bg-surface-2"
                    >
                      <span className="min-w-0">
                        <span className="block text-[15px] font-medium group-hover:underline">{j.title}</span>
                        <span className="mt-0.5 flex items-center gap-1 text-[13px] text-muted">
                          <PinIcon className="size-3.5 shrink-0" />
                          <span className="truncate">{j.location}</span>
                          {j.department && <span className="truncate"> · {j.department}</span>}
                        </span>
                      </span>
                      <ExternalIcon className="mt-1 shrink-0 text-muted" />
                      <span className="sr-only">(opens the posting on {g.company.name}&apos;s job board)</span>
                    </a>
                  </li>
                ))}
              </ul>
              {!q && !role && g.total > g.jobs.length && jobBoards[g.company.id] && (
                <a
                  href={jobBoards[g.company.id]}
                  target="_blank"
                  rel="noopener"
                  className="flex items-center gap-1 border-t border-border px-5 py-3 text-[14px] font-medium text-sea hover:bg-surface-2"
                >
                  See all {g.total} roles at {g.company.name} <ExternalIcon />
                </a>
              )}
            </section>
          ))}
        </div>
      )}
      <p className="mt-10 text-[13px] text-muted">
        Roles in Helsinki, Espoo, Vantaa, elsewhere in Finland, or remote within Europe. Always check the posting on the
        company&apos;s site.
      </p>
    </div>
  );
}

function formatUpdated(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Helsinki" }).format(new Date(iso));
}

/** JobsView bound to the live URL (rendered inside Suspense; the static fallback is plain JobsView). */
export function JobsViewLive(props: Omit<React.ComponentProps<typeof JobsView>, "params">) {
  return <JobsView {...props} params={useSearchParams()} />;
}

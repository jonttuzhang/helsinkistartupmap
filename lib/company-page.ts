import type { Company, Job, SiteData, StartupEvent } from "./types";
import { distanceKm } from "./filters";

/** HSL Journey Planner link with the company as the destination (origin left for the user). */
export function hslDirectionsUrl(c: Pick<Company, "address" | "lat" | "lon">): string {
  return `https://reittiopas.hsl.fi/reitti/-/${encodeURIComponent(`${c.address}::${c.lat},${c.lon}`)}`;
}

export function nearestCompanies(c: Company, all: Company[], n = 4): { company: Company; km: number }[] {
  return all
    .filter((o) => o.id !== c.id)
    .map((o) => ({ company: o, km: distanceKm(c, o) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, n);
}

export type CompanyPageData = {
  company: Company;
  jobs: Job[];
  jobTotal: number;
  jobBoard: string | null;
  events: StartupEvent[];
  hub: Company | null;
  residents: Company[];
  nearby: { company: Company; km: number }[];
};

export function companyPageData(data: SiteData, id: string, today: string): CompanyPageData | null {
  const company = data.companies.find((c) => c.id === id);
  if (!company) return null;
  const jobs = data.jobs.filter((j) => j.companyId === id).sort((a, b) => a.title.localeCompare(b.title, "en"));
  return {
    company,
    jobs,
    jobTotal: Math.max(data.jobTotals[id] ?? 0, jobs.length),
    jobBoard: data.jobBoards[id] ?? null,
    events: data.events.filter((e) => e.companyIds.includes(id) && e.date >= today).sort((a, b) => a.date.localeCompare(b.date)),
    hub: company.hubId ? (data.companies.find((c) => c.id === company.hubId) ?? null) : null,
    residents: company.isHub ? data.companies.filter((c) => c.hubId === id) : [],
    nearby: nearestCompanies(company, data.companies),
  };
}

/** schema.org Organization for search engines. Only fields we actually know. */
export function organizationJsonLd(c: Company, siteUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: c.name,
    ...(c.website ? { url: c.website } : {}),
    ...(c.founded ? { foundingDate: String(c.founded) } : {}),
    description: c.description,
    address: {
      "@type": "PostalAddress",
      streetAddress: c.address.split(",")[0]?.trim(),
      addressLocality: /espoo/i.test(c.address) ? "Espoo" : /vantaa/i.test(c.address) ? "Vantaa" : "Helsinki",
      addressCountry: "FI",
    },
    geo: { "@type": "GeoCoordinates", latitude: c.lat, longitude: c.lon },
    ...(c.logoUrl ? { logo: new URL(c.logoUrl, siteUrl).toString() } : {}),
  };
}

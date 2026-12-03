import companiesJson from "@/seed/companies.json";
import eventsJson from "@/seed/events.json";
import jobsJson from "@/data/jobs.json";
import logoIds from "@/data/logos.json";
import { companiesFromSeed, type SeedCompany } from "../companies";
import { eventsFromSeed, type SeedEvent } from "../events";
import { flattenJobsFile } from "../jobs/parse";
import type { JobsFile } from "../jobs/types";
import type { SiteData } from "../types";

/** Read-only data bundled with the app: seed/*.json + data/jobs.json. */
export function loadSeedData(): SiteData {
  const companies = companiesFromSeed(companiesJson as SeedCompany[], new Set(logoIds as string[]));
  const events = eventsFromSeed(eventsJson as SeedEvent[], companies);
  const jobsFile = jobsJson as JobsFile;
  const known = new Set(companies.map((c) => c.id));
  const { jobs, totals, boards } = flattenJobsFile(jobsFile);
  return {
    companies,
    jobs: jobs.filter((j) => known.has(j.companyId)),
    jobTotals: Object.fromEntries(Object.entries(totals).filter(([id]) => known.has(id))),
    jobBoards: Object.fromEntries(Object.entries(boards).filter(([id]) => known.has(id))),
    events,
    featured: [], // Featured cards only ever come from the database. Never invent sponsors.
    demo: true,
    jobsUpdatedAt: jobsFile.generatedAt,
  };
}

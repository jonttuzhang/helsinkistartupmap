import type { Company, Job } from "../types";
import { fold } from "../text";
import { jobCategory, JOB_CATEGORIES, type JobCategory } from "./category";

export type JobGroup = { company: Company; jobs: Job[]; total: number };

/** Search roles by title, department, location and company name. Every word must match. */
export function filterJobs(
  jobs: Job[],
  companies: Map<string, Company>,
  q: string,
  companyId: string | null,
  role: string | null = null,
): Job[] {
  const words = fold(q).split(" ").filter(Boolean);
  return jobs.filter((j) => {
    if (companyId && j.companyId !== companyId) return false;
    if (role && jobCategory(j.title) !== role) return false;
    if (!words.length) return true;
    const hay = fold([j.title, j.department ?? "", j.location, companies.get(j.companyId)?.name ?? ""].join(" "));
    return words.every((w) => hay.includes(w));
  });
}

/** Group by company, companies with the most open roles first, roles A–Z. */
export function groupJobs(jobs: Job[], companies: Map<string, Company>, totals: Record<string, number>): JobGroup[] {
  const groups = new Map<string, Job[]>();
  for (const j of jobs) groups.set(j.companyId, [...(groups.get(j.companyId) ?? []), j]);
  return Array.from(groups, ([id, list]) => ({
    company: companies.get(id)!,
    jobs: [...list].sort((a, b) => a.title.localeCompare(b.title, "en")),
    total: Math.max(totals[id] ?? 0, list.length),
  }))
    .filter((g) => g.company)
    .sort((a, b) => b.total - a.total || a.company.name.localeCompare(b.company.name, "en"));
}

/** Role counts for the chips, in a fixed order, skipping empty ones. */
export function roleCounts(jobs: Job[]): { role: JobCategory; count: number }[] {
  const counts = new Map<JobCategory, number>();
  for (const j of jobs) counts.set(jobCategory(j.title), (counts.get(jobCategory(j.title)) ?? 0) + 1);
  return JOB_CATEGORIES.filter((r) => counts.get(r)).map((role) => ({ role, count: counts.get(role)! }));
}

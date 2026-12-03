import type { Company, Job } from "../types";
import { fold } from "../text";

export type JobGroup = { company: Company; jobs: Job[]; total: number };

/** Search roles by title, department, location and company name. Every word must match. */
export function filterJobs(jobs: Job[], companies: Map<string, Company>, q: string, companyId: string | null): Job[] {
  const words = fold(q).split(" ").filter(Boolean);
  return jobs.filter((j) => {
    if (companyId && j.companyId !== companyId) return false;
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

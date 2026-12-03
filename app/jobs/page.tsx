import type { Metadata } from "next";
import { Suspense } from "react";
import { getSiteData } from "@/lib/data";
import { JobsView } from "@/components/jobs/JobsView";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Startup jobs in Helsinki",
  description: "Open roles at Helsinki-area startups, pulled daily from their public job boards.",
  alternates: { canonical: "/jobs" },
};

export default async function JobsPage() {
  const data = await getSiteData();
  const ids = new Set(data.jobs.map((j) => j.companyId));
  const companies = data.companies.filter((c) => ids.has(c.id));
  return (
    <Suspense>
      <JobsView jobs={data.jobs} companies={companies} jobTotals={data.jobTotals} jobBoards={data.jobBoards} updatedAt={data.jobsUpdatedAt} />
    </Suspense>
  );
}

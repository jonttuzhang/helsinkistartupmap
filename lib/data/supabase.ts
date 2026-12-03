import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "../config";
import type { SiteData } from "../types";
import {
  companyFromRow,
  eventFromRow,
  featuredFromRow,
  jobFromRow,
  type CompanyRow,
  type EventRow,
  type FeaturedRow,
  type JobRow,
} from "./rows";

/** Anonymous (publishable key) client. RLS limits it to approved/public rows. */
export function anonClient(): SupabaseClient {
  return createClient(config.supabaseUrl, config.supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    // Never let a slow database hang page rendering; getSiteData falls back to seed data.
    global: { fetch: (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(8000) }) },
  });
}

const PAGE = 1000; // PostgREST's default max-rows

/** Fetch every row of a query, page by page (PostgREST silently caps a single response). */
export async function fetchAll<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return rows;
  }
}

export async function loadSupabaseData(): Promise<SiteData> {
  const sb = anonClient();
  const nowIso = new Date().toISOString();
  const [companyRows, jobRows, eventRows, featured] = await Promise.all([
    fetchAll<CompanyRow>((a, b) => sb.from("companies").select("*").eq("status", "approved").order("id").range(a, b)),
    fetchAll<JobRow & { last_seen_at: string }>((a, b) =>
      sb
        .from("jobs")
        .select("id,company_id,title,location,url,department,source,last_seen_at")
        .eq("is_open", true)
        .order("id")
        .range(a, b),
    ),
    fetchAll<EventRow>((a, b) =>
      sb.from("events").select("*, company_events(company_id)").eq("status", "approved").order("date").order("id").range(a, b),
    ),
    sb
      .from("featured")
      .select("*")
      .eq("active", true)
      .or(`starts_at.is.null,starts_at.lte.${nowIso}`)
      .or(`ends_at.is.null,ends_at.gte.${nowIso}`)
      .order("position"),
  ]);
  if (featured.error) throw featured.error;

  // Hidden companies stay hidden everywhere: drop their jobs and event links too.
  const approved = new Set(companyRows.map((c) => c.id));
  const jobs = jobRows.filter((j) => approved.has(j.company_id));
  const jobList = jobs.map(jobFromRow);
  const totals: Record<string, number> = {};
  for (const j of jobList) totals[j.companyId] = (totals[j.companyId] ?? 0) + 1;
  const lastSeen = jobs.map((j) => j.last_seen_at).sort().at(-1) ?? null;

  const jobBoards: Record<string, string> = {};
  for (const r of companyRows) if (r.job_board_url) jobBoards[r.id] = r.job_board_url;

  const events = eventRows.map(eventFromRow).map((e) => ({ ...e, companyIds: e.companyIds.filter((id) => approved.has(id)) }));

  return {
    companies: companyRows.map(companyFromRow).sort((a, b) => a.name.localeCompare(b.name, "en")),
    jobBoards,
    jobs: jobList,
    jobTotals: totals,
    events,
    featured: ((featured.data ?? []) as FeaturedRow[]).map(featuredFromRow),
    demo: false,
    jobsUpdatedAt: lastSeen,
  };
}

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

export async function loadSupabaseData(): Promise<SiteData> {
  const sb = anonClient();
  const nowIso = new Date().toISOString();
  const [companies, jobs, events, featured] = await Promise.all([
    sb.from("companies").select("*").eq("status", "approved").order("name"),
    sb.from("jobs").select("id,company_id,title,location,url,department,source,last_seen_at").eq("is_open", true),
    sb.from("events").select("*, company_events(company_id)").eq("status", "approved").order("date"),
    sb
      .from("featured")
      .select("*")
      .eq("active", true)
      .or(`starts_at.is.null,starts_at.lte.${nowIso}`)
      .or(`ends_at.is.null,ends_at.gte.${nowIso}`)
      .order("position"),
  ]);
  for (const r of [companies, jobs, events, featured]) if (r.error) throw r.error;

  const jobList = ((jobs.data ?? []) as (JobRow & { last_seen_at: string })[]).map(jobFromRow);
  const totals: Record<string, number> = {};
  for (const j of jobList) totals[j.companyId] = (totals[j.companyId] ?? 0) + 1;
  const lastSeen = ((jobs.data ?? []) as { last_seen_at: string }[]).map((j) => j.last_seen_at).sort().at(-1) ?? null;

  const companyRows = (companies.data ?? []) as CompanyRow[];
  const jobBoards: Record<string, string> = {};
  for (const r of companyRows) if (r.job_board_url) jobBoards[r.id] = r.job_board_url;

  return {
    companies: companyRows.map(companyFromRow),
    jobBoards,
    jobs: jobList,
    jobTotals: totals,
    events: ((events.data ?? []) as EventRow[]).map(eventFromRow),
    featured: ((featured.data ?? []) as FeaturedRow[]).map(featuredFromRow),
    demo: false,
    jobsUpdatedAt: lastSeen,
  };
}

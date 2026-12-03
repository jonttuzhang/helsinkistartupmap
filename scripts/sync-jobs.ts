/**
 * Pull open roles from the public Ashby / Greenhouse / Lever job-board APIs listed in
 * seed/ats-boards.json, keep Helsinki-area / Finland / Remote-Europe roles, and write them to
 * Supabase (when SUPABASE_SERVICE_ROLE_KEY is set) or to data/jobs.json.
 *
 *   pnpm sync:jobs              live APIs, falls back per company to the previous data
 *   pnpm sync:jobs --fixture    rebuild data/jobs.json from the newest seed/jobs-snapshot-*.json
 *   pnpm sync:jobs --dry-run    print a summary, write nothing
 */
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { apiUrl, boardUrl, jobsFileFromSnapshot, parseBoard, type SnapshotFile } from "../lib/jobs/parse";
import type { BoardsFile, JobsFile } from "../lib/jobs/types";

const ROOT = join(import.meta.dirname, "..");
const args = new Set(process.argv.slice(2));
const useFixture = args.has("--fixture");
const dryRun = args.has("--dry-run");

const boards = JSON.parse(readFileSync(join(ROOT, "seed/ats-boards.json"), "utf8")) as BoardsFile;

function latestSnapshot(): { file: string; data: SnapshotFile } {
  const files = readdirSync(join(ROOT, "seed"))
    .filter((f) => /^jobs-snapshot-\d{4}-\d{2}-\d{2}\.json$/.test(f))
    .sort();
  const file = files.at(-1);
  if (!file) throw new Error("No seed/jobs-snapshot-*.json found");
  return { file, data: JSON.parse(readFileSync(join(ROOT, "seed", file), "utf8")) as SnapshotFile };
}

function previousFile(): JobsFile | null {
  const p = join(ROOT, "data/jobs.json");
  if (!existsSync(p)) return null;
  try {
    return JSON.parse(readFileSync(p, "utf8")) as JobsFile;
  } catch {
    return null;
  }
}

async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: { accept: "application/json", "user-agent": "helsinkistartupmap-job-sync/1.0" },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function buildLive(): Promise<{ file: JobsFile; ok: string[]; failed: string[] }> {
  const prev = previousFile();
  const fallback = prev ?? jobsFileFromSnapshot(latestSnapshot().data, new Date().toISOString());
  const companies: JobsFile["companies"] = {};
  const ok: string[] = [];
  const failed: string[] = [];
  for (const [companyId, board] of Object.entries(boards)) {
    try {
      const jobs = parseBoard(companyId, board.provider, await fetchJson(apiUrl(board)));
      companies[companyId] = { provider: board.provider, boardUrl: boardUrl(board), total: jobs.length, jobs };
      ok.push(companyId);
    } catch (err) {
      failed.push(`${companyId} (${(err as Error).message})`);
      const old = fallback.companies[companyId];
      if (old) companies[companyId] = old;
    }
  }
  return { file: { generatedAt: new Date().toISOString(), source: ok.length ? "live" : fallback.source, companies }, ok, failed };
}

async function writeSupabase(file: JobsFile, syncedIds: string[]) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const sb = createClient(url, key, { auth: { persistSession: false } });
  const now = new Date().toISOString();
  for (const companyId of syncedIds) {
    const c = file.companies[companyId];
    if (!c) continue;
    const rows = c.jobs.map((j) => ({
      id: j.id,
      company_id: j.companyId,
      title: j.title,
      location: j.location,
      url: j.url,
      department: j.department,
      source: j.source,
      is_open: true,
      last_seen_at: now,
    }));
    if (rows.length) {
      const { error } = await sb.from("jobs").upsert(rows, { onConflict: "id" });
      if (error) throw error;
    }
    // Roles no longer on the board are closed, not deleted, so history stays.
    const { error } = await sb
      .from("jobs")
      .update({ is_open: false })
      .eq("company_id", companyId)
      .eq("is_open", true)
      .lt("last_seen_at", now);
    if (error) throw error;
  }
}

async function main() {
  let file: JobsFile;
  let synced: string[];
  if (useFixture) {
    const snap = latestSnapshot();
    const date = snap.file.match(/\d{4}-\d{2}-\d{2}/)![0];
    file = jobsFileFromSnapshot(snap.data, `${date}T00:00:00.000Z`);
    synced = Object.keys(file.companies);
    console.log(`Built jobs from ${snap.file}`);
  } else {
    const live = await buildLive();
    file = live.file;
    synced = live.ok;
    console.log(`Fetched ${live.ok.length}/${Object.keys(boards).length} boards.`);
    if (live.failed.length) console.warn(`Failed (kept previous data): ${live.failed.join(", ")}`);
  }

  const total = Object.values(file.companies).reduce((n, c) => n + c.jobs.length, 0);
  console.log(`${total} relevant roles across ${Object.keys(file.companies).length} companies.`);
  if (dryRun) return;

  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    await writeSupabase(file, synced);
    console.log("Wrote to Supabase.");
  } else {
    writeFileSync(join(ROOT, "data/jobs.json"), JSON.stringify(file, null, 2) + "\n");
    console.log("Wrote data/jobs.json (no Supabase service key set).");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

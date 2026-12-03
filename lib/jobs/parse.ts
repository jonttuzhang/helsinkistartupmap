import type { Job, JobSource } from "../types";
import type { BoardConfig, JobsFile } from "./types";
import { isRelevantLocation } from "./location";

/* ---------- Raw API shapes (only the fields we use) ---------- */

export type AshbyResponse = {
  jobs: {
    id: string;
    title: string;
    department?: string | null;
    team?: string | null;
    location?: string | null;
    secondaryLocations?: { location?: string | null }[];
    isRemote?: boolean | null;
    workplaceType?: string | null;
    isListed?: boolean;
    jobUrl: string;
    address?: { postalAddress?: { addressLocality?: string; addressRegion?: string; addressCountry?: string } } | null;
  }[];
};

export type GreenhouseResponse = {
  jobs: {
    id: number;
    title: string;
    absolute_url: string;
    location?: { name?: string | null } | null;
    departments?: { name: string }[];
    offices?: { name?: string | null; location?: string | null }[];
  }[];
};

export type LeverResponse = {
  id: string;
  text: string;
  hostedUrl: string;
  categories?: {
    location?: string | null;
    allLocations?: string[] | null;
    team?: string | null;
    department?: string | null;
  };
  workplaceType?: string | null;
  country?: string | null;
}[];

/* ---------- Parsers: raw response → relevant Job[] ---------- */

export function parseAshby(companyId: string, data: AshbyResponse): Job[] {
  return (data.jobs ?? [])
    .filter((j) => j.isListed !== false && isHttpUrl(j.jobUrl) && j.title)
    .flatMap((j) => {
      const pa = j.address?.postalAddress;
      const locations = [
        j.location ?? "",
        ...(j.secondaryLocations ?? []).map((s) => s.location ?? ""),
        [pa?.addressLocality, pa?.addressCountry].filter(Boolean).join(", "),
      ];
      const remote = Boolean(j.isRemote) || j.workplaceType === "Remote";
      if (!isRelevantLocation(locations, remote)) return [];
      return [
        {
          id: `${companyId}:${j.id}`,
          companyId,
          title: decodeEntities(j.title.trim()),
          location: decodeEntities(uniqueJoin([j.location ?? "", ...(j.secondaryLocations ?? []).map((s) => s.location ?? "")])),
          url: j.jobUrl,
          department: j.department || j.team || null,
          source: "ashby" as const,
        },
      ];
    });
}

export function parseGreenhouse(companyId: string, data: GreenhouseResponse): Job[] {
  return (data.jobs ?? []).flatMap((j) => {
    if (!isHttpUrl(j.absolute_url) || !j.title) return [];
    const locations = [j.location?.name ?? "", ...(j.offices ?? []).flatMap((o) => [o.name ?? "", o.location ?? ""])];
    if (!isRelevantLocation(locations)) return [];
    return [
      {
        id: `${companyId}:${j.id}`,
        companyId,
        title: decodeEntities(j.title.trim()),
        location: decodeEntities(j.location?.name?.trim() || uniqueJoin(locations)),
        url: j.absolute_url,
        department: j.departments?.[0]?.name ?? null,
        source: "greenhouse" as const,
      },
    ];
  });
}

export function parseLever(companyId: string, data: LeverResponse): Job[] {
  return (Array.isArray(data) ? data : []).flatMap((j) => {
    if (!isHttpUrl(j.hostedUrl) || !j.text) return [];
    const cats = j.categories ?? {};
    const locations = [cats.location ?? "", ...(cats.allLocations ?? []), j.country === "FI" ? "Finland" : ""];
    const remote = j.workplaceType === "remote";
    if (!isRelevantLocation(locations, remote)) return [];
    return [
      {
        id: `${companyId}:${j.id}`,
        companyId,
        title: decodeEntities(j.text.trim()),
        location: decodeEntities(uniqueJoin([cats.location ?? "", ...(cats.allLocations ?? [])])),
        url: j.hostedUrl,
        department: cats.team || cats.department || null,
        source: "lever" as const,
      },
    ];
  });
}

export function parseBoard(companyId: string, provider: JobSource, data: unknown): Job[] {
  switch (provider) {
    case "ashby":
      return parseAshby(companyId, data as AshbyResponse);
    case "greenhouse":
      return parseGreenhouse(companyId, data as GreenhouseResponse);
    case "lever":
      return parseLever(companyId, data as LeverResponse);
  }
}

/* ---------- Endpoints ---------- */

export function apiUrl(board: BoardConfig): string {
  const slug = encodeURIComponent(board.slug);
  switch (board.provider) {
    case "ashby":
      return `https://api.ashbyhq.com/posting-api/job-board/${slug}?includeCompensation=false`;
    case "greenhouse":
      return `https://boards-api.greenhouse.io/v1/boards/${slug}/jobs`;
    case "lever":
      return `https://api${board.region === "eu" ? ".eu" : ""}.lever.co/v0/postings/${slug}?mode=json`;
  }
}

export function boardUrl(board: BoardConfig): string {
  const slug = encodeURIComponent(board.slug);
  switch (board.provider) {
    case "ashby":
      return `https://jobs.ashbyhq.com/${slug}`;
    case "greenhouse":
      return `https://job-boards.greenhouse.io/${slug}`;
    case "lever":
      return `https://jobs${board.region === "eu" ? ".eu" : ""}.lever.co/${slug}`;
  }
}

/* ---------- Snapshot (seed/jobs-snapshot-*.json) ---------- */

export type SnapshotFile = Record<string, { src: string; total: number; roles: [string, string, string][] }>;

const SNAPSHOT_PROVIDERS: Record<string, JobSource> = { ab: "ashby", gh: "greenhouse", lv: "lever" };

/** Stable id from a posting URL: Greenhouse gh_jid / numeric id, else the last path segment. */
export function idFromUrl(url: string): string {
  try {
    const u = new URL(url);
    const jid = u.searchParams.get("gh_jid");
    if (jid) return jid;
    const parts = u.pathname.split("/").filter(Boolean);
    return parts[parts.length - 1] ?? url;
  } catch {
    return url;
  }
}

export function jobsFileFromSnapshot(snapshot: SnapshotFile, generatedAt: string): JobsFile {
  const companies: JobsFile["companies"] = {};
  for (const [companyId, entry] of Object.entries(snapshot)) {
    const [prefix, slug = ""] = entry.src.split(":");
    const provider = SNAPSHOT_PROVIDERS[prefix ?? ""];
    if (!provider) continue;
    const jobs: Job[] = entry.roles
      .filter(([, location]) => isRelevantLocation([location]))
      .map(([title, location, url]) => ({
        id: `${companyId}:${idFromUrl(url)}`,
        companyId,
        title,
        location,
        url,
        department: null,
        source: provider,
      }));
    companies[companyId] = {
      provider,
      boardUrl: boardUrl({ provider, slug }),
      total: Math.max(entry.total, jobs.length),
      jobs,
    };
  }
  return { generatedAt, source: "snapshot", companies };
}

/** Flatten a JobsFile into the jobs list + per-company totals used by the UI. */
export function flattenJobsFile(file: JobsFile): {
  jobs: Job[];
  totals: Record<string, number>;
  boards: Record<string, string>;
} {
  const jobs: Job[] = [];
  const totals: Record<string, number> = {};
  const boards: Record<string, string> = {};
  for (const [id, c] of Object.entries(file.companies)) {
    jobs.push(...c.jobs);
    if (c.total > 0) totals[id] = c.total;
    boards[id] = c.boardUrl;
  }
  return { jobs, totals, boards };
}

/** Greenhouse (and sometimes Lever) titles arrive HTML-escaped, e.g. "R&amp;D". */
export function decodeEntities(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

/** Only absolute http(s) posting links (the jobs table requires them too). */
export function isHttpUrl(u: unknown): u is string {
  if (typeof u !== "string") return false;
  try {
    return /^https?:$/.test(new URL(u).protocol);
  } catch {
    return false;
  }
}

function uniqueJoin(parts: string[]): string {
  return Array.from(new Set(parts.map((p) => p.trim()).filter(Boolean))).join("; ");
}

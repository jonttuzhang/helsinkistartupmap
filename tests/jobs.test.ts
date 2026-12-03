import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  apiUrl,
  boardUrl,
  flattenJobsFile,
  idFromUrl,
  jobsFileFromSnapshot,
  parseAshby,
  parseBoard,
  parseGreenhouse,
  parseLever,
  type SnapshotFile,
} from "@/lib/jobs/parse";
import { isRelevantLocation } from "@/lib/jobs/location";
import { filterJobs, groupJobs } from "@/lib/jobs/view";
import { loadSeedData } from "@/lib/data/seed";

const fixture = (name: string) => JSON.parse(readFileSync(join(__dirname, "fixtures", `${name}.json`), "utf8"));
const snapshot = JSON.parse(
  readFileSync(join(__dirname, "../seed/jobs-snapshot-2026-12-03.json"), "utf8"),
) as SnapshotFile;

describe("location filter", () => {
  it.each([
    [["Helsinki"], false, true],
    [["Espoo"], false, true],
    [["Vantaa, Finland"], false, true],
    [["Helsingfors"], false, true],
    [["Helsinki, Uusimaa"], false, true],
    [["Tampere, Finland"], false, true],
    [["Stockholm, Sweden", "Helsinki, Finland"], false, true],
    [["Berlin, Germany"], false, false],
    [["Remote - Europe"], false, true],
    [["Remote (EMEA)"], false, true],
    [["Europe"], true, true],
    [["Remote"], false, false],
    [["Remote", "United States"], true, false],
    [["Eurovision Street, London"], false, false],
  ])("%j remote=%s → %s", (locs, remote, expected) => {
    expect(isRelevantLocation(locs, remote)).toBe(expected);
  });
});

describe("Ashby parser", () => {
  const jobs = parseAshby("supercell", fixture("ashby"));
  it("keeps Helsinki and remote-Europe roles, drops others and unlisted", () => {
    const titles = jobs.map((j) => j.title);
    expect(titles).toContain("Product Lead, Game Engine");
    expect(titles).toContain("Test fixture role (Remote EU)");
    expect(titles).not.toContain("Test fixture role (San Francisco)");
    expect(titles).not.toContain("Test fixture role (Remote anywhere)");
    expect(titles).not.toContain("Test fixture role (unlisted)");
    expect(jobs).toHaveLength(4);
  });
  it("maps fields", () => {
    expect(jobs[0]).toEqual({
      id: "supercell:ced1857b-2a07-45ee-a8d7-aa784a275ba6",
      companyId: "supercell",
      title: "Product Lead, Game Engine",
      location: "Helsinki",
      url: "https://jobs.ashbyhq.com/supercell/ced1857b-2a07-45ee-a8d7-aa784a275ba6",
      department: "Games",
      source: "ashby",
    });
  });
});

describe("Greenhouse parser", () => {
  const jobs = parseGreenhouse("wolt", fixture("greenhouse"));
  it("keeps Finnish roles, including ones only listed via offices", () => {
    expect(jobs.map((j) => j.title)).toEqual([
      "B2B Demand Generation Specialist - Finland",
      "Customer Support Associate",
      "DashOS Sales Manager",
      "Test fixture role (Stockholm office list)",
    ]);
    expect(jobs[0]!.id).toBe("wolt:8430322");
    expect(jobs[0]!.source).toBe("greenhouse");
  });
});

describe("Lever parser", () => {
  const jobs = parseLever("upright", fixture("lever"));
  it("keeps Finnish and remote-EMEA roles", () => {
    expect(jobs).toHaveLength(3);
    expect(jobs.map((j) => j.title)).toContain("Test fixture role (Remote EMEA)");
    expect(jobs.map((j) => j.title)).not.toContain("Test fixture role (New York)");
    expect(jobs[0]!.department).toBe("Engineering");
  });
  it("is reachable through parseBoard", () => {
    expect(parseBoard("upright", "lever", fixture("lever"))).toEqual(jobs);
  });
});

describe("endpoints", () => {
  it("builds API and board URLs", () => {
    expect(apiUrl({ provider: "ashby", slug: "supercell" })).toBe(
      "https://api.ashbyhq.com/posting-api/job-board/supercell?includeCompensation=false",
    );
    expect(apiUrl({ provider: "greenhouse", slug: "wolt" })).toBe("https://boards-api.greenhouse.io/v1/boards/wolt/jobs");
    expect(apiUrl({ provider: "lever", slug: "x", region: "eu" })).toBe("https://api.eu.lever.co/v0/postings/x?mode=json");
    expect(boardUrl({ provider: "lever", slug: "uprightproject" })).toBe("https://jobs.lever.co/uprightproject");
  });
  it("extracts stable ids from posting URLs", () => {
    expect(idFromUrl("https://www.relexsolutions.com/careers/jobs/?gh_jid=8039875003")).toBe("8039875003");
    expect(idFromUrl("https://job-boards.greenhouse.io/wolt/jobs/8430322")).toBe("8430322");
  });
});

describe("snapshot fixture", () => {
  const file = jobsFileFromSnapshot(snapshot, "2026-12-03T00:00:00.000Z");
  it("covers every company in the snapshot with its provider", () => {
    expect(Object.keys(file.companies).sort()).toEqual(Object.keys(snapshot).sort());
    expect(file.companies.upright!.provider).toBe("lever");
    expect(file.companies.relex!.provider).toBe("greenhouse");
  });
  it("keeps all snapshot roles (they are all in Finland) and the board totals", () => {
    const { jobs, totals, boards } = flattenJobsFile(file);
    const roles = Object.values(snapshot).reduce((n, c) => n + c.roles.length, 0);
    expect(jobs).toHaveLength(roles);
    expect(totals.iceye).toBe(85);
    expect(boards.supercell).toBe("https://jobs.ashbyhq.com/supercell");
    expect(new Set(jobs.map((j) => j.id)).size).toBe(jobs.length);
  });
  it("matches the committed data/jobs.json", () => {
    const committed = JSON.parse(readFileSync(join(__dirname, "../data/jobs.json"), "utf8"));
    if (committed.source === "snapshot") expect(committed).toEqual(file);
  });
});

describe("jobs view", () => {
  const data = loadSeedData();
  const byId = new Map(data.companies.map((c) => [c.id, c]));
  it("searches titles and company names", () => {
    expect(filterJobs(data.jobs, byId, "engineer", null).length).toBeGreaterThan(0);
    expect(filterJobs(data.jobs, byId, "supercell", null).every((j) => j.companyId === "supercell")).toBe(true);
    expect(filterJobs(data.jobs, byId, "", "wolt").every((j) => j.companyId === "wolt")).toBe(true);
  });
  it("groups with the most roles first", () => {
    const groups = groupJobs(data.jobs, byId, data.jobTotals);
    expect(groups[0]!.company.id).toBe("iceye");
    const titles = groups[0]!.jobs.map((j) => j.title);
    expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b, "en")));
  });
});

describe("posting URL validation", () => {
  it("drops postings without an absolute http(s) URL", () => {
    expect(
      parseGreenhouse("wolt", {
        jobs: [
          { id: 1, title: "Relative", absolute_url: "/jobs/1", location: { name: "Helsinki" } },
          { id: 2, title: "Script", absolute_url: "javascript:alert(1)", location: { name: "Helsinki" } },
          { id: 3, title: "Good", absolute_url: "https://job-boards.greenhouse.io/wolt/jobs/3", location: { name: "Helsinki" } },
        ],
      }).map((j) => j.title),
    ).toEqual(["Good"]);
    expect(parseLever("x", [{ id: "a", text: "No url", hostedUrl: "", categories: { location: "Helsinki" } }])).toEqual([]);
    expect(parseAshby("x", { jobs: [{ id: "a", title: "No url", jobUrl: "", location: "Helsinki" }] })).toEqual([]);
  });
});

describe("HTML entities", () => {
  it("decodes titles from the APIs", async () => {
    const { decodeEntities } = await import("@/lib/jobs/parse");
    expect(decodeEntities("Tax (Wolt &amp; Deliveroo) &#8211; R&amp;D &quot;x&quot;")).toBe('Tax (Wolt & Deliveroo) – R&D "x"');
    expect(
      parseGreenhouse("wolt", {
        jobs: [{ id: 9, title: "Data &amp; AI Lead", absolute_url: "https://job-boards.greenhouse.io/wolt/jobs/9", location: { name: "Helsinki" } }],
      })[0]!.title,
    ).toBe("Data & AI Lead");
  });
});

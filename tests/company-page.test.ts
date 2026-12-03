import { describe, expect, it } from "vitest";
import { companyPageData, hslDirectionsUrl, nearestCompanies, organizationJsonLd } from "@/lib/company-page";
import { loadSeedData } from "@/lib/data/seed";

const data = loadSeedData();

describe("company pages", () => {
  it("collects jobs, events, hub and nearby companies", () => {
    const p = companyPageData(data, "saidot", "2026-12-01")!;
    expect(p.hub?.id).toBe("maria01");
    expect(p.nearby).toHaveLength(4);
    expect(p.nearby[0]!.km).toBeLessThanOrEqual(p.nearby[1]!.km);
    expect(companyPageData(data, "nope", "2026-12-01")).toBeNull();
    const sc = companyPageData(data, "supercell", "2026-12-01")!;
    expect(sc.jobTotal).toBe(21);
    expect(sc.jobBoard).toBe("https://jobs.ashbyhq.com/supercell");
  });

  it("lists residents on hub pages and future events only", () => {
    const m = companyPageData(data, "maria01", "2026-12-08")!;
    expect(m.residents.map((r) => r.id)).toEqual(["saidot"]);
    expect(m.events.every((e) => e.date >= "2026-12-08")).toBe(true);
  });

  it("nearest excludes the company itself", () => {
    const c = data.companies.find((x) => x.id === "wolt")!;
    expect(nearestCompanies(c, data.companies).some((n) => n.company.id === "wolt")).toBe(false);
  });

  it("builds HSL journey planner links and JSON-LD", () => {
    const c = data.companies.find((x) => x.id === "iceye")!;
    expect(hslDirectionsUrl(c)).toBe("https://reittiopas.hsl.fi/reitti/-/Maarintie%206%2C%20Espoo%3A%3A60.18435%2C24.82512".replace(/60\.18435%2C24\.82512/, `${c.lat}%2C${c.lon}`));
    const ld = organizationJsonLd(c, "https://helsinkistartupmap.fi");
    expect(ld.address.addressLocality).toBe("Espoo");
    expect(ld.url).toBe("https://iceye.com");
  });
});

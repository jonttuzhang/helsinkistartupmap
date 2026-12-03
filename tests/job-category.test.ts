import { describe, expect, it } from "vitest";
import { jobCategory } from "@/lib/jobs/category";
import { loadSeedData } from "@/lib/data/seed";

describe("job categories", () => {
  it.each([
    ["Senior (Lead) Software Engineer", "Engineering"],
    ["Engineering Manager, Connectors & Data Factory", "Engineering"],
    ["Member of Technical Staff (Software)", "Engineering"],
    ["(Senior) FPGA Engineer", "Engineering"],
    ["Senior/Staff GRC Engineer (Security)", "Engineering"],
    ["AI/ML Engineer", "Data & AI"],
    ["Senior Data Scientist", "Data & AI"],
    ["Member of Technical Staff (Data Science)", "Data & AI"],
    ["Senior Computer Vision Engineer, Face Tracking", "Data & AI"],
    ["Senior (Lead) Cloud Data Engineer", "Data & AI"],
    ["Principal Product Manager, Live Ops & Monetization, Hay Day", "Product"],
    ["Product Lead, Game Engine", "Product"],
    ["Lead Product Designer | Platform Engineering", "Design"],
    ["Senior UX/UI Artist, Clash Royale", "Design"],
    ["Principal Lighting Artist", "Design"],
    ["Live Ops Designer, Hay Day", "Design"],
    ["Product Marketing Manager, Brawl Stars", "Sales & Marketing"],
    ["Enterprise Account Executive, EMEA, English-speaking", "Sales & Marketing"],
    ["Field Sales Engineer, Defence", "Sales & Marketing"],
    ["Senior Solution Engineer, EMEA", "Sales & Marketing"],
    ["GTM, AI Engineer", "Sales & Marketing"],
    ["Customer Support Associate", "Operations"],
    ["Procurement Data Manager", "Operations"],
    ["Open Application: Global Manufacturing Operations (GMO)", "Operations"],
    ["Open application", "Other"],
  ])("%s → %s", (title, cat) => {
    expect(jobCategory(title)).toBe(cat);
  });

  it("places most real roles somewhere specific", () => {
    const jobs = loadSeedData().jobs;
    const other = jobs.filter((j) => jobCategory(j.title) === "Other");
    expect(other.length / jobs.length).toBeLessThan(0.1);
  });
});

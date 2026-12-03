import { describe, expect, it } from "vitest";
import { companyDraftFromSubmission, draftProblems, uniqueCompanyId, type SubmissionRow } from "@/lib/admin";

const sub: SubmissionRow = {
  id: "s1",
  name: "Example Oy",
  website: "https://example.fi",
  address: "Lapinlahdenkatu 16, Helsinki",
  sector: "AI",
  stage: "Early stage",
  description: "Test submission.",
  logo_path: null,
  contact_email: "a@example.fi",
  status: "pending",
  company_id: null,
  review_note: null,
  created_at: "2026-12-03T00:00:00Z",
};

describe("admin helpers", () => {
  it("makes unique ids", () => {
    expect(uniqueCompanyId("Example Oy", new Set())).toBe("example-oy");
    expect(uniqueCompanyId("Example Oy", new Set(["example-oy", "example-oy-2"]))).toBe("example-oy-3");
    expect(uniqueCompanyId("Ääkkönen & Co", new Set())).toBe("aakkonen-co");
  });

  it("drafts a company and requires coordinates before publishing", () => {
    const d = companyDraftFromSubmission(sub, new Set());
    expect(d.id).toBe("example-oy");
    expect(d.verified).toBe(true);
    expect(draftProblems(d)).toContain("Set coordinates (geocode the address or type them).");
    expect(draftProblems({ ...d, lat: 60.16716, lon: 24.92137 })).toEqual([]);
    expect(draftProblems({ ...d, id: "Bad Id", lat: 1, lon: 1 })).toHaveLength(1);
  });
});

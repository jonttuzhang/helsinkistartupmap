import type { CompanyRow } from "./data/rows";
import { slugify } from "./text";

export type SubmissionRow = {
  id: string;
  name: string;
  website: string;
  address: string;
  sector: string;
  stage: string;
  description: string;
  logo_path: string | null;
  contact_email: string;
  status: "pending" | "approved" | "rejected";
  company_id: string | null;
  review_note: string | null;
  created_at: string;
};

/** A free company id based on the name: "Example Oy" → "example-oy", then "example-oy-2", ... */
export function uniqueCompanyId(name: string, taken: ReadonlySet<string>): string {
  const base = slugify(name).slice(0, 56) || "company";
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`;
}

/** Draft company row from a submission; lat/lon come from geocoding (or the admin). */
export function companyDraftFromSubmission(s: SubmissionRow, taken: ReadonlySet<string>): CompanyRow {
  return {
    id: uniqueCompanyId(s.name, taken),
    name: s.name,
    sector: s.sector,
    stage: s.stage,
    founded: null,
    website: s.website,
    address: s.address,
    lat: Number.NaN,
    lon: Number.NaN,
    description: s.description,
    // The company wrote these details itself, so they start verified; admins can untick it.
    verified: true,
    is_hub: false,
    hub_id: null,
    logo_url: null,
  };
}

/** Problems that block publishing a draft, as readable messages. */
export function draftProblems(c: CompanyRow): string[] {
  const out: string[] = [];
  if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(c.id)) out.push("Id must be lowercase letters, numbers and dashes.");
  if (!c.name.trim()) out.push("Name is required.");
  if (!Number.isFinite(c.lat) || !Number.isFinite(c.lon)) out.push("Set coordinates (geocode the address or type them).");
  else if (c.lat < -90 || c.lat > 90 || c.lon < -180 || c.lon > 180) out.push("Coordinates are out of range.");
  if (c.description.length > 500) out.push("Description is too long.");
  return out;
}

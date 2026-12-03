export const SECTORS = [
  "AI",
  "Climate",
  "Consumer",
  "Deep tech",
  "Fintech",
  "Food",
  "Gaming",
  "Health",
  "Mobility",
  "Software",
  "Hub",
] as const;

export const STAGES = ["Early stage", "Scaleup", "Public", "Acquired", "Hub"] as const;

export type Company = {
  id: string;
  name: string;
  sector: string;
  stage: string;
  founded: number | null;
  /** Full URL with protocol, or null. */
  website: string | null;
  address: string;
  lat: number;
  lon: number;
  description: string;
  /** False until a person has checked stage + description. All seed rows start unverified. */
  verified: boolean;
  /** A startup hub / co-working space (Maria 01, A Grid, Epicenter). */
  isHub: boolean;
  /** Id of the hub this company is based at, if its address matches one. */
  hubId: string | null;
  /** Local logo path (/logos/{id}.png) or null to use a monogram tile. */
  logoUrl: string | null;
};

export type JobSource = "ashby" | "greenhouse" | "lever";

export type Job = {
  id: string;
  companyId: string;
  title: string;
  location: string;
  url: string;
  department: string | null;
  source: JobSource;
};

export type StartupEvent = {
  id: string;
  /** Local Helsinki date, YYYY-MM-DD. */
  date: string;
  /** Local Helsinki start time, HH:MM, or null when unknown. */
  time: string | null;
  title: string;
  type: string;
  venue: string;
  organizer: string;
  free: boolean;
  url: string;
  /** Companies or hubs whose name matches the venue or organiser. */
  companyIds: string[];
};

export type Featured = {
  id: string;
  companyId: string | null;
  title: string;
  blurb: string;
  url: string;
  imageUrl: string | null;
  position: number;
};

export type SiteData = {
  companies: Company[];
  jobs: Job[];
  /** Total open roles per company as reported by the job board (may exceed jobs listed). */
  jobTotals: Record<string, number>;
  /** Public job-board page per company, for "See all roles". */
  jobBoards: Record<string, string>;
  events: StartupEvent[];
  featured: Featured[];
  /** True when running on bundled seed data (no Supabase configured). */
  demo: boolean;
  jobsUpdatedAt: string | null;
};

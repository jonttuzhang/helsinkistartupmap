import type { Company, Featured, Job, JobSource, StartupEvent } from "../types";

/** Database row shapes (snake_case) and mappers to app types. Kept pure for tests. */

export type CompanyRow = {
  id: string;
  name: string;
  sector: string;
  stage: string;
  founded: number | null;
  website: string | null;
  address: string;
  lat: number;
  lon: number;
  description: string;
  verified: boolean;
  is_hub: boolean;
  hub_id: string | null;
  logo_url: string | null;
  job_board_url?: string | null;
};

export type JobRow = {
  id: string;
  company_id: string;
  title: string;
  location: string;
  url: string;
  department: string | null;
  source: JobSource;
};

export type EventRow = {
  id: string;
  date: string;
  time: string | null;
  title: string;
  type: string;
  venue: string;
  organizer: string;
  free: boolean;
  url: string;
  company_events?: { company_id: string }[];
};

export type FeaturedRow = {
  id: string;
  company_id: string | null;
  title: string;
  blurb: string;
  url: string;
  image_url: string | null;
  position: number;
};

export const companyFromRow = (r: CompanyRow): Company => ({
  id: r.id,
  name: r.name,
  sector: r.sector,
  stage: r.stage,
  founded: r.founded,
  website: r.website,
  address: r.address,
  lat: Number(r.lat),
  lon: Number(r.lon),
  description: r.description,
  verified: r.verified,
  isHub: r.is_hub,
  hubId: r.hub_id,
  logoUrl: r.logo_url,
});

export const companyToRow = (c: Company): CompanyRow => ({
  id: c.id,
  name: c.name,
  sector: c.sector,
  stage: c.stage,
  founded: c.founded,
  website: c.website,
  address: c.address,
  lat: c.lat,
  lon: c.lon,
  description: c.description,
  verified: c.verified,
  is_hub: c.isHub,
  hub_id: c.hubId,
  logo_url: c.logoUrl,
});

export const jobFromRow = (r: JobRow): Job => ({
  id: r.id,
  companyId: r.company_id,
  title: r.title,
  location: r.location,
  url: r.url,
  department: r.department,
  source: r.source,
});

export const eventFromRow = (r: EventRow): StartupEvent => ({
  id: r.id,
  date: r.date,
  // Postgres `time` comes back as HH:MM:SS.
  time: r.time ? r.time.slice(0, 5) : null,
  title: r.title,
  type: r.type,
  venue: r.venue,
  organizer: r.organizer,
  free: r.free,
  url: r.url,
  companyIds: (r.company_events ?? []).map((ce) => ce.company_id),
});

export const featuredFromRow = (r: FeaturedRow): Featured => ({
  id: r.id,
  companyId: r.company_id,
  title: r.title,
  blurb: r.blurb,
  url: r.url,
  imageUrl: r.image_url,
  position: r.position,
});

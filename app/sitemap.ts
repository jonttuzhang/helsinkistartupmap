import type { MetadataRoute } from "next";
import { config } from "@/lib/config";
import { getSiteData } from "@/lib/data";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = config.siteUrl.replace(/\/$/, "");
  const now = new Date();
  const pages: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${base}/jobs`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/events`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/submit`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/newsletter`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.2 },
  ];
  const { companies } = await getSiteData();
  // One page per company, so each startup can be found by name.
  const companyPages = companies.map((c) => ({
    url: `${base}/company/${encodeURIComponent(c.id)}`,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));
  return [...pages, ...companyPages];
}

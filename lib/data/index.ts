import { cache } from "react";
import { isSupabaseConfigured } from "../config";
import type { SiteData } from "../types";
import { loadSeedData } from "./seed";
import { loadSupabaseData } from "./supabase";

/**
 * The single entry point for reading site data.
 * Supabase when NEXT_PUBLIC_SUPABASE_URL + key are set, bundled seed JSON otherwise.
 * If Supabase is configured but unreachable we fall back to seed data rather than
 * showing an empty map, and log the error.
 */
export const getSiteData = cache(async (): Promise<SiteData> => {
  if (!isSupabaseConfigured()) return loadSeedData();
  try {
    return await loadSupabaseData();
  } catch (err) {
    console.error("[data] Supabase read failed, using seed data:", err);
    return loadSeedData();
  }
});

export { isSupabaseConfigured as isLiveData };

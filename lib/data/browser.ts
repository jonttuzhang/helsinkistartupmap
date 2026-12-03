"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config, isSupabaseConfigured } from "../config";

let client: SupabaseClient | null = null;

/** Browser client for /admin: keeps the admin's session in localStorage. RLS does the rest. */
export function browserClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  client ??= createClient(config.supabaseUrl, config.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "hsm-admin-auth" },
  });
  return client;
}

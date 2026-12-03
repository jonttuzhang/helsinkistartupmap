import "server-only";
import { isSupabaseConfigured } from "../config";
import type { LogoType, NewsletterInput, SubmissionInput } from "../validation";
import { anonClient } from "./supabase";

/**
 * Public writes. Both use the publishable (anon) key; RLS + column grants only allow
 * inserting a pending submission or an unconfirmed signup. In demo mode nothing is saved.
 */
export type WriteResult = { saved: true } | { saved: false; demo: true } | { saved: false; demo: false; error: string };

const CONTENT_TYPES: Record<LogoType, string> = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" };

export async function saveSubmission(
  input: SubmissionInput,
  logo: { bytes: Uint8Array; type: LogoType } | null,
): Promise<WriteResult> {
  if (!isSupabaseConfigured()) return { saved: false, demo: true };
  const sb = anonClient();
  let logoPath: string | null = null;
  if (logo) {
    logoPath = `pending/${crypto.randomUUID()}.${logo.type}`;
    const up = await sb.storage
      .from("submission-logos")
      .upload(logoPath, logo.bytes, { contentType: CONTENT_TYPES[logo.type], upsert: false });
    if (up.error) {
      console.error("[submit] logo upload failed", up.error.message);
      logoPath = null; // Still save the submission; an admin can ask for the logo.
    }
  }
  const { error } = await sb.from("submissions").insert({
    name: input.name,
    website: input.website,
    address: input.address,
    sector: input.sector,
    stage: input.stage,
    description: input.description,
    logo_path: logoPath,
    contact_email: input.contactEmail,
    consent: true,
  });
  if (error) {
    console.error("[submit] insert failed", error.message);
    return { saved: false, demo: false, error: "Something went wrong saving your submission. Please try again." };
  }
  return { saved: true };
}

export async function saveNewsletterSignup(input: NewsletterInput, source: string): Promise<WriteResult> {
  if (!isSupabaseConfigured()) return { saved: false, demo: true };
  const { error } = await anonClient()
    .from("newsletter_signups")
    .insert({ email: input.email, consent: true, source: source.slice(0, 40) });
  // 23505 = already signed up. Report success so the form doesn't reveal who is subscribed.
  if (error && error.code !== "23505") {
    console.error("[newsletter] insert failed", error.message);
    return { saved: false, demo: false, error: "Something went wrong. Please try again." };
  }
  return { saved: true };
}

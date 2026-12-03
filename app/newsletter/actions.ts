"use server";

import { fieldErrors, newsletterSchema } from "@/lib/validation";
import { saveNewsletterSignup } from "@/lib/data/write";
import type { FormState } from "@/components/forms/form-state";

export async function signupNewsletter(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "");
  if (formData.get("fax")) return { status: "saved" }; // honeypot
  const parsed = newsletterSchema.safeParse({ email, consent: formData.get("consent") ?? undefined });
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error), values: { email } };
  const source = String(formData.get("source") ?? "newsletter-page");
  const result = await saveNewsletterSignup(parsed.data, source);
  if (result.saved) return { status: "saved" };
  if (result.demo) return { status: "demo" };
  return { status: "error", message: result.error, values: { email } };
}

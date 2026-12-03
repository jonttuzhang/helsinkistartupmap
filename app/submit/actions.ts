"use server";

import { fieldErrors, readLogo, submissionSchema } from "@/lib/validation";
import { saveSubmission } from "@/lib/data/write";
import type { FormState } from "@/components/forms/form-state";

export async function submitCompany(_prev: FormState, formData: FormData): Promise<FormState> {
  const values: Record<string, string> = {};
  for (const [k, v] of formData.entries()) if (typeof v === "string") values[k] = v;
  delete values.consent;

  // Honeypot: real people never see or fill this field. Pretend it worked.
  if (values.fax) return { status: "saved" };

  const parsed = submissionSchema.safeParse({
    name: values.name ?? "",
    website: values.website ?? "",
    address: values.address ?? "",
    sector: values.sector ?? "",
    stage: values.stage ?? "",
    description: values.description ?? "",
    contactEmail: values.contactEmail ?? "",
    consent: formData.get("consent") ?? undefined,
  });
  const logo = await readLogo(formData.get("logo") instanceof File ? (formData.get("logo") as File) : null);
  const errors = parsed.success ? {} : fieldErrors(parsed.error);
  if (!logo.ok) errors.logo = logo.error;
  if (!parsed.success || !logo.ok) return { status: "error", errors, values };

  const result = await saveSubmission(parsed.data, logo.logo);
  if (result.saved) return { status: "saved" };
  if (result.demo) return { status: "demo" };
  return { status: "error", message: result.error, values };
}

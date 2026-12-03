import { z } from "zod";
import { SECTORS } from "./types";

/** Sectors and stages a company can pick when listing itself (hubs are added by admins). */
export const SUBMIT_SECTORS = [...SECTORS.filter((s) => s !== "Hub"), "Other"] as const;
export const SUBMIT_STAGES = ["Early stage", "Scaleup", "Public", "Acquired"] as const;

export const MAX_LOGO_BYTES = 1024 * 1024;
export type LogoType = "png" | "jpg" | "webp";

/** Identify an image from its first bytes, ignoring the browser-supplied MIME type. */
export function sniffImageType(bytes: Uint8Array): LogoType | null {
  const b = bytes;
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (
    b.length >= 12 &&
    String.fromCharCode(b[0]!, b[1]!, b[2]!, b[3]!) === "RIFF" &&
    String.fromCharCode(b[8]!, b[9]!, b[10]!, b[11]!) === "WEBP"
  )
    return "webp";
  return null;
}

const trimmed = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, min <= 1 ? `${label} is required` : `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);

const email = z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email address"));

const website = z
  .string()
  .trim()
  .min(1, "Website is required")
  .max(300)
  .transform((v) => (/^https?:\/\//i.test(v) ? v : `https://${v}`))
  .refine((v) => {
    try {
      const u = new URL(v);
      return /^https?:$/.test(u.protocol) && u.hostname.includes(".") && !u.username && !u.password;
    } catch {
      return false;
    }
  }, "Enter a valid website, e.g. example.fi");

/** Checkbox: browsers send "on" when ticked and nothing when not. */
const consent = z.preprocess((v) => v === "on" || v === "true" || v === true, z.literal(true, "Please tick the box to continue"));

export const submissionSchema = z.object({
  name: trimmed(2, 100, "Company name"),
  website,
  address: trimmed(3, 200, "Address"),
  sector: z.enum(SUBMIT_SECTORS, "Choose a sector"),
  stage: z.enum(SUBMIT_STAGES, "Choose a stage"),
  description: trimmed(10, 280, "Description"),
  contactEmail: email,
  consent,
});
export type SubmissionInput = z.infer<typeof submissionSchema>;

export const newsletterSchema = z.object({
  email,
  consent,
});
export type NewsletterInput = z.infer<typeof newsletterSchema>;

/** Field → first error message, for showing next to inputs. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

/** Validate an uploaded logo. Returns its bytes + type, null when no file, or an error message. */
export async function readLogo(
  file: File | null,
): Promise<{ ok: true; logo: { bytes: Uint8Array; type: LogoType } | null } | { ok: false; error: string }> {
  if (!file || file.size === 0) return { ok: true, logo: null };
  if (file.size > MAX_LOGO_BYTES) return { ok: false, error: "Logo must be 1 MB or smaller" };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffImageType(bytes);
  if (!type) return { ok: false, error: "Logo must be a PNG, JPEG or WebP image" };
  return { ok: true, logo: { bytes, type } };
}

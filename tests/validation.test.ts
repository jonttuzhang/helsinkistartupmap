import { describe, expect, it } from "vitest";
import { fieldErrors, newsletterSchema, readLogo, sniffImageType, submissionSchema, MAX_LOGO_BYTES } from "@/lib/validation";

const valid = {
  name: "Example Oy",
  website: "example.fi",
  address: "Lapinlahdenkatu 16, Helsinki",
  sector: "AI",
  stage: "Early stage",
  description: "We build a test fixture for validation.",
  contactEmail: "Founder@Example.fi ",
  consent: "on",
};

describe("submission validation", () => {
  it("accepts a valid submission and normalises fields", () => {
    const r = submissionSchema.parse(valid);
    expect(r.website).toBe("https://example.fi");
    expect(r.contactEmail).toBe("founder@example.fi");
    expect(r.consent).toBe(true);
  });

  it("requires consent", () => {
    const r = submissionSchema.safeParse({ ...valid, consent: undefined });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error).consent).toMatch(/tick/);
  });

  it("rejects bad websites, emails, sectors and short descriptions", () => {
    const r = submissionSchema.safeParse({
      ...valid,
      website: "javascript:alert(1)",
      contactEmail: "nope",
      sector: "Crypto",
      description: "short",
    });
    expect(r.success).toBe(false);
    if (!r.success) {
      const e = fieldErrors(r.error);
      expect(Object.keys(e).sort()).toEqual(["contactEmail", "description", "sector", "website"]);
    }
    expect(submissionSchema.safeParse({ ...valid, website: "localhost" }).success).toBe(false);
    expect(submissionSchema.safeParse({ ...valid, website: "https://user:pw@example.fi" }).success).toBe(false);
  });

  it("caps lengths", () => {
    expect(submissionSchema.safeParse({ ...valid, description: "x".repeat(281) }).success).toBe(false);
    expect(submissionSchema.safeParse({ ...valid, name: "x".repeat(101) }).success).toBe(false);
  });
});

describe("newsletter validation", () => {
  it("needs an email and consent", () => {
    expect(newsletterSchema.safeParse({ email: "a@b.fi", consent: "on" }).success).toBe(true);
    expect(newsletterSchema.safeParse({ email: "a@b.fi" }).success).toBe(false);
    expect(newsletterSchema.safeParse({ email: "ab.fi", consent: "on" }).success).toBe(false);
  });
});

describe("logo checks", () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
  const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
  const webp = new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ");
  const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');

  it("sniffs image types from bytes", () => {
    expect(sniffImageType(png)).toBe("png");
    expect(sniffImageType(jpg)).toBe("jpg");
    expect(sniffImageType(webp)).toBe("webp");
    expect(sniffImageType(svg)).toBeNull();
  });

  it("ignores the declared MIME type and enforces size", async () => {
    expect(await readLogo(null)).toEqual({ ok: true, logo: null });
    const fakePng = new File([svg], "logo.png", { type: "image/png" });
    expect((await readLogo(fakePng)).ok).toBe(false);
    const big = new File([png, new Uint8Array(MAX_LOGO_BYTES)], "big.png", { type: "image/png" });
    expect(await readLogo(big)).toEqual({ ok: false, error: "Logo must be 1 MB or smaller" });
    const ok = await readLogo(new File([png], "a.png"));
    expect(ok.ok && ok.logo?.type).toBe("png");
  });
});

"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { submitCompany } from "@/app/submit/actions";
import { SUBMIT_SECTORS, SUBMIT_STAGES } from "@/lib/validation";
import { INITIAL_FORM_STATE } from "./form-state";
import { describedBy, Field } from "./Field";
import { FormResult } from "./FormResult";

export function SubmitForm({ demo }: { demo: boolean }) {
  const [state, action, pending] = useActionState(submitCompany, INITIAL_FORM_STATE);
  const e = state.errors ?? {};
  const v = state.values ?? {};
  const [descLen, setDescLen] = useState(0);

  if (state.status === "saved" || state.status === "demo") {
    return (
      <FormResult demo={state.status === "demo"} title={state.status === "demo" ? "Looks good" : "Thanks, we got it"}>
        {state.status === "demo" ? (
          <p>
            Your details are valid, but this copy of the site runs on demo data, so the submission was not stored.
          </p>
        ) : (
          <p>We review every listing by hand. If it&apos;s approved, your company appears on the map, usually within a week.</p>
        )}
      </FormResult>
    );
  }

  return (
    <form action={action} noValidate className="space-y-5" aria-describedby={state.message ? "form-message" : undefined}>
      {demo && (
        <p className="rounded-2xl border border-border bg-surface-2 px-4 py-3 text-[14px] text-muted">
          <strong className="text-text">Demo mode.</strong> The form validates your details but does not save them.
        </p>
      )}
      {(state.message || Object.keys(e).length > 0) && (
        <p id="form-message" role="alert" className="rounded-2xl bg-[#fdecea] px-4 py-3 text-[14px] text-[#8a1c12] dark:bg-[#3a1512] dark:text-[#ffb4ab]">
          {state.message ?? "Please fix the highlighted fields."}
        </p>
      )}

      <Field id="name" label="Company name" error={e.name}>
        <input {...describedBy("name", e.name)} className="field" required maxLength={100} defaultValue={v.name} autoComplete="organization" />
      </Field>

      <Field id="website" label="Website" error={e.website}>
        <input
          {...describedBy("website", e.website)}
          className="field"
          required
          inputMode="url"
          placeholder="example.fi"
          defaultValue={v.website}
          autoComplete="url"
        />
      </Field>

      <Field id="address" label="Street address" hint="Where your team works in the Helsinki area, e.g. Lapinlahdenkatu 16, Helsinki." error={e.address}>
        <input {...describedBy("address", e.address, true)} className="field" required maxLength={200} defaultValue={v.address} autoComplete="street-address" />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="sector" label="Sector" error={e.sector}>
          <select {...describedBy("sector", e.sector)} className="field" required defaultValue={v.sector ?? ""}>
            <option value="" disabled>
              Choose…
            </option>
            {SUBMIT_SECTORS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
        <Field id="stage" label="Stage" error={e.stage}>
          <select {...describedBy("stage", e.stage)} className="field" required defaultValue={v.stage ?? ""}>
            <option value="" disabled>
              Choose…
            </option>
            {SUBMIT_STAGES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
      </div>

      <Field id="description" label="Short description" hint={`One or two sentences about what you do. ${descLen}/280`} error={e.description}>
        <textarea
          {...describedBy("description", e.description, true)}
          className="field"
          required
          rows={3}
          maxLength={280}
          defaultValue={v.description}
          onChange={(ev) => setDescLen(ev.target.value.length)}
        />
      </Field>

      <Field id="logo" label="Logo" optional hint="Square PNG, JPEG or WebP, up to 1 MB." error={e.logo}>
        <input
          {...describedBy("logo", e.logo, true)}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="block w-full text-[14px] text-muted file:mr-3 file:h-10 file:rounded-full file:border file:border-border file:bg-surface file:px-4 file:text-[14px] file:font-medium file:text-text hover:file:bg-surface-2"
        />
      </Field>

      <Field id="contactEmail" label="Contact email" hint="Only used to ask about your listing. Never shown on the site." error={e.contactEmail}>
        <input
          {...describedBy("contactEmail", e.contactEmail, true)}
          type="email"
          className="field"
          required
          defaultValue={v.contactEmail}
          autoComplete="email"
        />
      </Field>

      {/* Honeypot for bots: hidden from people and assistive tech. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="fax">Fax</label>
        <input id="fax" name="fax" tabIndex={-1} autoComplete="off" />
      </div>

      <div>
        <label className="flex items-start gap-3 text-[14px]">
          <input
            type="checkbox"
            name="consent"
            id="consent"
            className="mt-0.5 size-5 shrink-0 accent-[var(--tram-bright)]"
            aria-invalid={e.consent ? true : undefined}
            aria-describedby={e.consent ? "consent-error" : undefined}
          />
          <span>
            I agree that Helsinki Startup Map stores these details to review the listing, and publishes the company details
            (not my email) if it is approved. See the{" "}
            <Link href="/privacy" className="underline underline-offset-2">
              privacy notice
            </Link>
            .
          </span>
        </label>
        {e.consent && (
          <p id="consent-error" className="mt-1.5 text-[13px] font-medium text-[#b42318] dark:text-[#ff8a80]">
            {e.consent}
          </p>
        )}
      </div>

      <button type="submit" className="btn-primary h-12 w-full text-[15px] sm:w-auto sm:px-8" disabled={pending}>
        {pending ? "Sending…" : "Submit for review"}
      </button>
    </form>
  );
}

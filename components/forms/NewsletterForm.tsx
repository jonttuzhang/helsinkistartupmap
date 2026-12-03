"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signupNewsletter } from "@/app/newsletter/actions";
import { INITIAL_FORM_STATE } from "./form-state";
import { describedBy, Field } from "./Field";
import { FormResult } from "./FormResult";

export function NewsletterForm({ demo, source = "newsletter-page" }: { demo: boolean; source?: string }) {
  const [state, action, pending] = useActionState(signupNewsletter, INITIAL_FORM_STATE);
  const e = state.errors ?? {};

  if (state.status === "saved" || state.status === "demo") {
    return (
      <FormResult demo={state.status === "demo"} title={state.status === "demo" ? "Looks good" : "Almost there"}>
        {state.status === "demo" ? (
          <p>Your email is valid, but this copy of the site runs on demo data, so it was not stored.</p>
        ) : (
          <p>Thanks! When the newsletter starts, we&apos;ll email you once to confirm before sending anything else.</p>
        )}
      </FormResult>
    );
  }

  return (
    <form action={action} noValidate className="space-y-5">
      {demo && (
        <p className="rounded-2xl border border-border bg-surface-2 px-4 py-3 text-[14px] text-muted">
          <strong className="text-text">Demo mode.</strong> The form validates your email but does not save it.
        </p>
      )}
      {state.message && (
        <p role="alert" className="rounded-2xl bg-[#fdecea] px-4 py-3 text-[14px] text-[#8a1c12] dark:bg-[#3a1512] dark:text-[#ffb4ab]">
          {state.message}
        </p>
      )}
      <input type="hidden" name="source" value={source} />
      <Field id="email" label="Email" error={e.email}>
        <input {...describedBy("email", e.email)} type="email" className="field" required autoComplete="email" defaultValue={state.values?.email} />
      </Field>
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="nl-fax">Fax</label>
        <input id="nl-fax" name="fax" tabIndex={-1} autoComplete="off" />
      </div>
      <div>
        <label className="flex items-start gap-3 text-[14px]">
          <input
            type="checkbox"
            name="consent"
            className="mt-0.5 size-5 shrink-0 accent-[var(--tram-bright)]"
            aria-invalid={e.consent ? true : undefined}
            aria-describedby={e.consent ? "nl-consent-error" : undefined}
          />
          <span>
            Email me the Helsinki Startup Map newsletter. I can unsubscribe at any time. See the{" "}
            <Link href="/privacy" className="underline underline-offset-2">
              privacy notice
            </Link>
            .
          </span>
        </label>
        {e.consent && (
          <p id="nl-consent-error" className="mt-1.5 text-[13px] font-medium text-[#b42318] dark:text-[#ff8a80]">
            {e.consent}
          </p>
        )}
      </div>
      <button type="submit" className="btn-primary h-12 w-full text-[15px] sm:w-auto sm:px-8" disabled={pending}>
        {pending ? "Signing up…" : "Sign up"}
      </button>
    </form>
  );
}

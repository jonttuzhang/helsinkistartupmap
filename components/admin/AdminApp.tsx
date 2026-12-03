"use client";

import { useEffect, useState } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { browserClient } from "@/lib/data/browser";
import { SubmissionsPanel } from "./SubmissionsPanel";
import { CompaniesPanel } from "./CompaniesPanel";
import { FeaturedPanel } from "./FeaturedPanel";

type Tab = "submissions" | "companies" | "featured";

export function AdminApp() {
  const [sb] = useState<SupabaseClient | null>(() => browserClient());
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("submissions");

  useEffect(() => {
    if (!sb) return;
    sb.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, [sb]);

  useEffect(() => {
    if (!sb || !session) return;
    let cancelled = false;
    sb.rpc("is_admin").then(({ data }) => {
      if (!cancelled) setIsAdmin(data === true);
    });
    return () => {
      cancelled = true;
    };
  }, [sb, session]);

  if (!sb || loading) return <p className="mt-6 text-muted">Loading…</p>;
  if (!session) return <SignIn sb={sb} />;
  if (isAdmin === null) return <p className="mt-6 text-muted">Checking access…</p>;
  if (!isAdmin)
    return (
      <div className="panel mt-6 p-6">
        <p className="font-semibold">{session.user.email} is not an admin.</p>
        <p className="mt-2 text-[14px] text-muted">Ask an existing admin to add you to the admins table.</p>
        <button type="button" className="btn-secondary mt-4" onClick={() => sb.auth.signOut()}>
          Sign out
        </button>
      </div>
    );

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Admin sections">
          <ul className="flex gap-1 rounded-full bg-surface-2 p-1">
            {(["submissions", "companies", "featured"] as const).map((t) => (
              <li key={t}>
                <button
                  type="button"
                  aria-current={tab === t ? "page" : undefined}
                  onClick={() => setTab(t)}
                  className={`h-8 rounded-full px-4 text-sm font-medium capitalize ${tab === t ? "bg-surface shadow-sm" : "text-muted hover:text-text"}`}
                >
                  {t}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-3 text-[13px] text-muted">
          {session.user.email}
          <button type="button" className="btn-secondary h-8 px-3 text-[13px]" onClick={() => sb.auth.signOut()}>
            Sign out
          </button>
        </div>
      </div>
      <div className="mt-6">
        {tab === "submissions" && <SubmissionsPanel sb={sb} session={session} />}
        {tab === "companies" && <CompaniesPanel sb={sb} />}
        {tab === "featured" && <FeaturedPanel sb={sb} />}
      </div>
    </div>
  );
}

function SignIn({ sb }: { sb: SupabaseClient }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await sb.auth.signInWithOtp({
      email: email.trim(),
      // Only existing users (created in the Supabase dashboard) can sign in.
      options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/admin` },
    });
    setBusy(false);
    if (error) setError(error.message);
    else setSent(true);
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await sb.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: "email" });
    setBusy(false);
    if (error) setError(error.message);
  };

  return (
    <div className="panel mt-6 max-w-md p-6">
      <h2 className="text-lg font-semibold">Sign in</h2>
      {!sent ? (
        <form onSubmit={send} className="mt-4 space-y-4">
          <div>
            <label htmlFor="admin-email" className="label">
              Email
            </label>
            <input id="admin-email" type="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </div>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? "Sending…" : "Email me a sign-in link"}
          </button>
        </form>
      ) : (
        <form onSubmit={verify} className="mt-4 space-y-4">
          <p className="text-[14px] text-muted">Check {email} for a sign-in link, or enter the code from the email.</p>
          <div>
            <label htmlFor="admin-code" className="label">
              Code
            </label>
            <input
              id="admin-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              className="field"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary" disabled={busy || code.trim().length < 6}>
            Sign in
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="mt-3 text-[13px] font-medium text-[#b42318] dark:text-[#ff8a80]">
          {error}
        </p>
      )}
    </div>
  );
}

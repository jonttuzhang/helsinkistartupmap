"use client";

import { useEffect, useState } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { companyDraftFromSubmission, draftProblems, type SubmissionRow } from "@/lib/admin";
import type { CompanyRow } from "@/lib/data/rows";
import { sniffImageType } from "@/lib/validation";
import { CompanyEditor } from "./CompanyEditor";
import { Notice } from "./ui";

export function SubmissionsPanel({ sb, session }: { sb: SupabaseClient; session: Session }) {
  const [rows, setRows] = useState<SubmissionRow[]>([]);
  const [showAll, setShowAll] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [version, setVersion] = useState(0);
  const load = () => setVersion((v) => v + 1);

  useEffect(() => {
    let cancelled = false;
    let q = sb.from("submissions").select("*").order("created_at", { ascending: false }).limit(200);
    if (!showAll) q = q.eq("status", "pending");
    q.then(({ data, error }) => {
      if (cancelled) return;
      if (error) setError(error.message);
      else setRows((data ?? []) as SubmissionRow[]);
    });
    return () => {
      cancelled = true;
    };
  }, [sb, showAll, version]);

  return (
    <section aria-labelledby="subs-h">
      <div className="flex items-center justify-between">
        <h2 id="subs-h" className="text-xl font-semibold">
          {showAll ? "All submissions" : "Pending submissions"} <span className="text-muted">({rows.length})</span>
        </h2>
        <label className="flex items-center gap-2 text-[14px]">
          <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} /> Show reviewed
        </label>
      </div>
      {error && <Notice kind="error">{error}</Notice>}
      {rows.length === 0 && <p className="mt-6 text-muted">Nothing to review.</p>}
      <ul className="mt-4 space-y-3">
        {rows.map((s) => (
          <li key={s.id} className="panel p-4">
            <button type="button" className="flex w-full items-start justify-between gap-3 text-left" onClick={() => setOpenId(openId === s.id ? null : s.id)} aria-expanded={openId === s.id}>
              <span>
                <span className="block font-semibold">{s.name}</span>
                <span className="text-[13px] text-muted">
                  {s.sector} · {s.stage} · {s.address} · {new Date(s.created_at).toLocaleDateString("en-GB")}
                </span>
              </span>
              <span className={`tag ${s.status === "approved" ? "tag-green" : s.status === "pending" ? "tag-blue" : ""}`}>{s.status}</span>
            </button>
            {openId === s.id && <Review sb={sb} session={session} sub={s} onDone={load} />}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Review({ sb, session, sub, onDone }: { sb: SupabaseClient; session: Session; sub: SubmissionRow; onDone: () => void }) {
  const [draft, setDraft] = useState<CompanyRow | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [note, setNote] = useState(sub.review_note ?? "");
  const [msg, setMsg] = useState<{ kind: "error" | "ok"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await sb.from("companies").select("id");
      if (cancelled) return;
      setDraft(companyDraftFromSubmission(sub, new Set((data ?? []).map((r: { id: string }) => r.id))));
      if (sub.logo_path) {
        const signed = await sb.storage.from("submission-logos").createSignedUrl(sub.logo_path, 600);
        if (!cancelled) setLogoUrl(signed.data?.signedUrl ?? null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sb, sub]);

  const geocode = async () => {
    if (!draft) return;
    setMsg(null);
    const res = await fetch(`/api/admin/geocode?q=${encodeURIComponent(draft.address)}`, {
      headers: { authorization: `Bearer ${session.access_token}` },
    });
    const body = await res.json();
    if (!res.ok) return setMsg({ kind: "error", text: body.error ?? "Geocoding failed" });
    setDraft({ ...draft, lat: body.lat, lon: body.lon });
    setMsg({
      kind: body.inHelsinkiArea ? "ok" : "error",
      text: `${body.label}${body.inHelsinkiArea ? "" : " (outside the Helsinki area: check it)"}`,
    });
  };

  const approve = async () => {
    if (!draft) return;
    const problems = draftProblems(draft);
    if (problems.length) return setMsg({ kind: "error", text: problems.join(" ") });
    setBusy(true);
    setMsg(null);
    try {
      // 1. Company first, so a taken id fails before anything else is touched.
      const ins = await sb.from("companies").insert({ ...draft, logo_url: null, status: "approved" });
      if (ins.error) {
        throw new Error(ins.error.code === "23505" ? `The id “${draft.id}” is taken. Choose another.` : ins.error.message);
      }
      // 2. Logo: re-check the bytes (the bucket only checks the declared type), never overwrite.
      let logoNote = "";
      if (sub.logo_path) {
        const file = await sb.storage.from("submission-logos").download(sub.logo_path);
        const bytes = file.data ? new Uint8Array(await file.data.arrayBuffer()) : null;
        const type = bytes ? sniffImageType(bytes) : null;
        if (!bytes || !type) {
          logoNote = " The logo was not a valid image and was skipped.";
        } else {
          const path = `${draft.id}.${type}`;
          const contentType = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" }[type];
          const up = await sb.storage.from("logos").upload(path, bytes, { upsert: false, contentType });
          if (up.error) logoNote = ` Logo upload failed (${up.error.message}).`;
          else {
            await sb.from("companies").update({ logo_url: sb.storage.from("logos").getPublicUrl(path).data.publicUrl }).eq("id", draft.id);
            await sb.storage.from("submission-logos").remove([sub.logo_path]);
          }
        }
      }
      // 3. Mark the submission approved.
      const upd = await sb
        .from("submissions")
        .update({ status: "approved", company_id: draft.id, review_note: note || null, reviewed_by: session.user.id, reviewed_at: new Date().toISOString() })
        .eq("id", sub.id);
      if (upd.error) throw upd.error;
      setMsg({ kind: "ok", text: `Published as /company/${draft.id}.${logoNote}` });
      onDone();
    } catch (e) {
      setMsg({ kind: "error", text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const reject = async () => {
    setBusy(true);
    const { error } = await sb
      .from("submissions")
      .update({ status: "rejected", review_note: note || null, reviewed_by: session.user.id, reviewed_at: new Date().toISOString() })
      .eq("id", sub.id);
    setBusy(false);
    if (error) setMsg({ kind: "error", text: error.message });
    else onDone();
  };

  if (!draft) return <p className="mt-4 text-muted">Loading…</p>;
  return (
    <div className="mt-4 space-y-4 border-t border-border pt-4">
      <dl className="grid gap-x-6 gap-y-1 text-[14px] sm:grid-cols-[max-content_1fr]">
        <dt className="text-muted">Contact</dt>
        <dd>
          <a className="underline" href={`mailto:${sub.contact_email}`}>
            {sub.contact_email}
          </a>
        </dd>
        <dt className="text-muted">Website</dt>
        <dd>
          <a className="underline" href={sub.website} target="_blank" rel="noopener noreferrer">
            {sub.website}
          </a>
        </dd>
        <dt className="text-muted">Logo</dt>
        <dd>
          {/* eslint-disable-next-line @next/next/no-img-element -- signed URL preview */}
          {logoUrl ? <img src={logoUrl} alt="Submitted logo" className="size-16 rounded-xl border border-border bg-white object-contain" /> : "None"}
        </dd>
      </dl>
      {sub.status === "pending" ? (
        <>
          <CompanyEditor value={draft} onChange={setDraft} idEditable />
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-secondary" onClick={geocode}>
              Geocode address
            </button>
          </div>
          <label className="block">
            <span className="label">Review note (internal)</span>
            <input className="field" value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary" onClick={approve} disabled={busy}>
              Approve and publish
            </button>
            <button type="button" className="btn-secondary" onClick={reject} disabled={busy}>
              Reject
            </button>
          </div>
        </>
      ) : (
        <p className="text-[14px] text-muted">
          {sub.status === "approved" && sub.company_id ? `Published as ${sub.company_id}.` : "Rejected."} {sub.review_note}
        </p>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { AField, Notice } from "./ui";

type FeaturedRow = {
  id: string;
  company_id: string | null;
  title: string;
  blurb: string;
  url: string;
  position: number;
  active: boolean;
  starts_at: string | null;
  ends_at: string | null;
};

const EMPTY = { company_id: "", title: "", blurb: "", url: "", position: 0, starts_at: "", ends_at: "" };

/** Featured cards along the bottom of the map. Only real, agreed placements go here. */
export function FeaturedPanel({ sb }: { sb: SupabaseClient }) {
  const [rows, setRows] = useState<FeaturedRow[]>([]);
  const [companies, setCompanies] = useState<{ id: string; name: string; website: string | null }[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [msg, setMsg] = useState<{ kind: "error" | "ok"; text: string } | null>(null);

  const [version, setVersion] = useState(0);
  const load = () => setVersion((v) => v + 1);

  useEffect(() => {
    let cancelled = false;
    Promise.all([sb.from("featured").select("*").order("position"), sb.from("companies").select("id,name,website").order("name")]).then(
      ([f, c]) => {
        if (cancelled) return;
        if (f.error) setMsg({ kind: "error", text: f.error.message });
        setRows((f.data ?? []) as FeaturedRow[]);
        setCompanies(c.data ?? []);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [sb, version]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await sb.from("featured").insert({
      company_id: form.company_id || null,
      title: form.title,
      blurb: form.blurb,
      url: form.url,
      position: Number(form.position) || 0,
      starts_at: form.starts_at || null,
      ends_at: form.ends_at || null,
    });
    if (error) return setMsg({ kind: "error", text: error.message });
    setForm(EMPTY);
    setMsg({ kind: "ok", text: "Added." });
    load();
  };

  const toggle = async (r: FeaturedRow) => {
    await sb.from("featured").update({ active: !r.active }).eq("id", r.id);
    load();
  };
  const remove = async (r: FeaturedRow) => {
    if (!window.confirm(`Delete “${r.title}”?`)) return;
    await sb.from("featured").delete().eq("id", r.id);
    load();
  };

  return (
    <section aria-labelledby="ft-h" className="space-y-6">
      <h2 id="ft-h" className="text-xl font-semibold">
        Featured cards <span className="text-muted">({rows.length})</span>
      </h2>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {rows.length === 0 ? (
        <p className="text-muted">No featured cards. The row on the map stays hidden until you add one.</p>
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <span>
                <span className="font-medium">{r.title}</span> <span className="text-[13px] text-muted">#{r.position} · {r.url}</span>
              </span>
              <span className="flex gap-2">
                <button type="button" className="btn-secondary h-8 px-3 text-[13px]" onClick={() => toggle(r)}>
                  {r.active ? "Deactivate" : "Activate"}
                </button>
                <button type="button" className="btn-secondary h-8 px-3 text-[13px]" onClick={() => remove(r)}>
                  Delete
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={add} className="panel grid gap-4 p-5 sm:grid-cols-2">
        <h3 className="font-semibold sm:col-span-2">Add a card</h3>
        <AField label="Company (optional)">
          <select
            className="field"
            value={form.company_id}
            onChange={(e) => {
              const c = companies.find((x) => x.id === e.target.value);
              setForm({ ...form, company_id: e.target.value, title: form.title || c?.name || "", url: form.url || c?.website || "" });
            }}
          >
            <option value="">None</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </AField>
        <AField label="Title">
          <input className="field" required maxLength={80} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </AField>
        <AField label="Blurb" wide>
          <input className="field" maxLength={140} value={form.blurb} onChange={(e) => setForm({ ...form, blurb: e.target.value })} />
        </AField>
        <AField label="Link">
          <input className="field" type="url" required value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
        </AField>
        <AField label="Position">
          <input className="field" type="number" value={form.position} onChange={(e) => setForm({ ...form, position: Number(e.target.value) })} />
        </AField>
        <AField label="Starts (optional)">
          <input className="field" type="datetime-local" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} />
        </AField>
        <AField label="Ends (optional)">
          <input className="field" type="datetime-local" value={form.ends_at} onChange={(e) => setForm({ ...form, ends_at: e.target.value })} />
        </AField>
        <div className="sm:col-span-2">
          <button type="submit" className="btn-primary">
            Add card
          </button>
        </div>
      </form>
    </section>
  );
}

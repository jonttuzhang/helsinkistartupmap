"use client";

import { useEffect, useMemo, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CompanyRow } from "@/lib/data/rows";
import { draftProblems } from "@/lib/admin";
import { fold } from "@/lib/text";
import { CompanyEditor } from "./CompanyEditor";
import { Notice } from "./ui";

type Row = CompanyRow & { status: "approved" | "hidden" };

export function CompaniesPanel({ sb }: { sb: SupabaseClient }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Row | null>(null);
  const [msg, setMsg] = useState<{ kind: "error" | "ok"; text: string } | null>(null);

  const [version, setVersion] = useState(0);
  const load = () => setVersion((v) => v + 1);

  useEffect(() => {
    let cancelled = false;
    sb.from("companies")
      .select("*")
      .order("name")
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) setMsg({ kind: "error", text: error.message });
        else setRows((data ?? []) as Row[]);
      });
    return () => {
      cancelled = true;
    };
  }, [sb, version]);

  const visible = useMemo(() => rows.filter((r) => fold(`${r.name} ${r.sector} ${r.address}`).includes(fold(q))), [rows, q]);

  const patch = async (id: string, values: Partial<Row>) => {
    const { error } = await sb.from("companies").update(values).eq("id", id);
    if (error) setMsg({ kind: "error", text: error.message });
    else {
      setMsg({ kind: "ok", text: "Saved." });
      load();
    }
  };

  const save = async () => {
    if (!editing) return;
    const problems = draftProblems(editing);
    if (problems.length) return setMsg({ kind: "error", text: problems.join(" ") });
    const { id, ...values } = editing;
    await patch(id, values);
    setEditing(null);
  };

  return (
    <section aria-labelledby="co-h">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="co-h" className="text-xl font-semibold">
          Companies <span className="text-muted">({rows.length})</span>
        </h2>
        <input type="search" aria-label="Filter companies" placeholder="Filter…" className="field h-10 max-w-xs" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {msg && (
        <div className="mt-3">
          <Notice kind={msg.kind}>{msg.text}</Notice>
        </div>
      )}
      {editing && (
        <div className="panel mt-4 space-y-4 p-5">
          <h3 className="font-semibold">Edit {editing.name}</h3>
          <CompanyEditor value={editing} onChange={(v) => setEditing({ ...editing, ...v })} idEditable={false} />
          <div className="flex gap-2">
            <button type="button" className="btn-primary" onClick={save}>
              Save
            </button>
            <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-[14px]">
          <thead className="text-[12px] uppercase tracking-wide text-muted">
            <tr>
              <th className="py-2 pr-3">Name</th>
              <th className="py-2 pr-3">Sector · stage</th>
              <th className="py-2 pr-3">Verified</th>
              <th className="py-2 pr-3">Visible</th>
              <th className="py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {visible.map((r) => (
              <tr key={r.id}>
                <td className="py-2 pr-3 font-medium">{r.name}</td>
                <td className="py-2 pr-3 text-muted">
                  {r.sector} · {r.stage}
                </td>
                <td className="py-2 pr-3">
                  <input type="checkbox" aria-label={`${r.name} verified`} checked={r.verified} onChange={(e) => patch(r.id, { verified: e.target.checked })} />
                </td>
                <td className="py-2 pr-3">
                  <input
                    type="checkbox"
                    aria-label={`${r.name} visible on the map`}
                    checked={r.status === "approved"}
                    onChange={(e) => patch(r.id, { status: e.target.checked ? "approved" : "hidden" })}
                  />
                </td>
                <td className="py-2 text-right">
                  <button type="button" className="text-sea underline underline-offset-2" onClick={() => setEditing(r)}>
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

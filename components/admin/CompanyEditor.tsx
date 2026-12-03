"use client";

import type { CompanyRow } from "@/lib/data/rows";
import { AField, SECTOR_OPTIONS, STAGE_OPTIONS } from "./ui";

/** Form fields for a company row. Controlled: the parent owns the draft. */
export function CompanyEditor({
  value,
  onChange,
  idEditable,
}: {
  value: CompanyRow;
  onChange: (next: CompanyRow) => void;
  idEditable: boolean;
}) {
  const set = <K extends keyof CompanyRow>(k: K, v: CompanyRow[K]) => onChange({ ...value, [k]: v });
  const num = (s: string) => (s.trim() === "" ? Number.NaN : Number(s));
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <AField label="Id (used in URLs)">
        <input className="field" value={value.id} disabled={!idEditable} onChange={(e) => set("id", e.target.value)} />
      </AField>
      <AField label="Name">
        <input className="field" value={value.name} onChange={(e) => set("name", e.target.value)} />
      </AField>
      <AField label="Sector">
        <select className="field" value={value.sector} onChange={(e) => set("sector", e.target.value)}>
          {[...new Set([value.sector, ...SECTOR_OPTIONS])].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </AField>
      <AField label="Stage">
        <select className="field" value={value.stage} onChange={(e) => set("stage", e.target.value)}>
          {[...new Set([value.stage, ...STAGE_OPTIONS])].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </AField>
      <AField label="Website">
        <input className="field" value={value.website ?? ""} onChange={(e) => set("website", e.target.value || null)} />
      </AField>
      <AField label="Founded">
        <input
          className="field"
          inputMode="numeric"
          value={value.founded ?? ""}
          onChange={(e) => set("founded", e.target.value ? Number(e.target.value) : null)}
        />
      </AField>
      <AField label="Address" wide>
        <input className="field" value={value.address} onChange={(e) => set("address", e.target.value)} />
      </AField>
      <AField label="Latitude">
        <input className="field" inputMode="decimal" value={Number.isFinite(value.lat) ? value.lat : ""} onChange={(e) => set("lat", num(e.target.value))} />
      </AField>
      <AField label="Longitude">
        <input className="field" inputMode="decimal" value={Number.isFinite(value.lon) ? value.lon : ""} onChange={(e) => set("lon", num(e.target.value))} />
      </AField>
      <AField label="Description" wide>
        <textarea className="field" rows={3} maxLength={500} value={value.description} onChange={(e) => set("description", e.target.value)} />
      </AField>
      <label className="flex items-center gap-2 text-[14px] sm:col-span-2">
        <input type="checkbox" className="size-4 accent-[var(--tram-bright)]" checked={value.verified} onChange={(e) => set("verified", e.target.checked)} />
        Verified (stage and description checked)
      </label>
    </div>
  );
}

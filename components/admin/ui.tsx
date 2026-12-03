"use client";

import type { ReactNode } from "react";

export function AField({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <label className={`block ${wide ? "sm:col-span-2" : ""}`}>
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

export function Notice({ kind, children }: { kind: "error" | "ok"; children: ReactNode }) {
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={`rounded-xl px-3 py-2 text-[13px] font-medium ${
        kind === "error" ? "bg-[#fdecea] text-[#8a1c12] dark:bg-[#3a1512] dark:text-[#ffb4ab]" : "bg-tram-soft text-tram"
      }`}
    >
      {children}
    </p>
  );
}

export const SECTOR_OPTIONS = ["AI", "Climate", "Consumer", "Deep tech", "Fintech", "Food", "Gaming", "Health", "Mobility", "Software", "Hub", "Other"];
export const STAGE_OPTIONS = ["Early stage", "Scaleup", "Public", "Acquired", "Hub"];

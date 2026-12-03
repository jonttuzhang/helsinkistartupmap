"use client";

import { useState } from "react";
import type { Company } from "@/lib/types";
import { monogram, monogramColor } from "@/lib/text";

/** Logo image, or a coloured monogram tile when there is no logo (or it fails to load). */
export function CompanyLogo({ company, size = 44 }: { company: Pick<Company, "id" | "name" | "logoUrl" | "isHub">; size?: number }) {
  const [failed, setFailed] = useState(false);
  const radius = company.isHub ? "50%" : Math.round(size * 0.26);
  const style = { width: size, height: size, borderRadius: radius } as const;
  if (company.logoUrl && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- tiny local PNGs, no optimisation needed
      <img
        src={company.logoUrl}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        onError={() => setFailed(true)}
        className="shrink-0 border border-border bg-white object-contain"
        style={style}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="grid shrink-0 place-items-center font-semibold text-white"
      style={{ ...style, background: monogramColor(company.id), fontSize: Math.round(size * 0.34) }}
    >
      {monogram(company.name)}
    </span>
  );
}

"use client";

import type { Company, Featured } from "@/lib/types";
import { CompanyLogo } from "../CompanyLogo";

/** Data-driven "Featured" cards along the bottom edge. Renders nothing when there are none. */
export function FeaturedRow({
  items,
  companies,
  onSelectCompany,
  className = "",
}: {
  items: Featured[];
  companies: Map<string, Company>;
  onSelectCompany: (id: string) => void;
  className?: string;
}) {
  if (items.length === 0) return null;
  return (
    <section aria-label="Featured" className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 p-3 ${className}`}>
      <ul className="no-scrollbar pointer-events-auto flex gap-2 overflow-x-auto">
        {items.map((f) => {
          const c = f.companyId ? companies.get(f.companyId) : undefined;
          const body = (
            <>
              {c ? (
                <CompanyLogo company={c} size={40} />
              ) : f.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={f.imageUrl} alt="" width={40} height={40} className="size-10 rounded-xl object-cover" />
              ) : null}
              <span className="min-w-0 text-left">
                <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">Featured</span>
                <span className="block truncate text-[14px] font-semibold">{f.title}</span>
                <span className="block truncate text-[12px] text-muted">{f.blurb}</span>
              </span>
            </>
          );
          const cls = "panel flex w-64 shrink-0 items-center gap-3 rounded-2xl p-3 hover:bg-surface-2";
          return (
            <li key={f.id}>
              {c ? (
                <button type="button" className={cls} onClick={() => onSelectCompany(c.id)}>
                  {body}
                </button>
              ) : (
                <a href={f.url} target="_blank" rel="noopener sponsored" className={cls}>
                  {body}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

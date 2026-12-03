import Link from "next/link";
import type { ReactNode } from "react";

/** Shown in place of a form after it is sent. Demo mode says clearly that nothing was saved. */
export function FormResult({ demo, title, children }: { demo: boolean; title: string; children: ReactNode }) {
  return (
    <div role="status" className="panel p-6" data-testid={demo ? "demo-notice" : "form-saved"}>
      {demo && (
        <p className="mb-3 inline-flex items-center rounded-full bg-[#fff4e5] px-3 py-1 text-[13px] font-semibold text-[#8a4b0b] dark:bg-[#3a2a12] dark:text-[#ffcc80]">
          Demo mode: not saved
        </p>
      )}
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      <div className="mt-2 text-[15px] text-muted">{children}</div>
      <Link href="/" className="btn-secondary mt-5">
        Back to the map
      </Link>
    </div>
  );
}

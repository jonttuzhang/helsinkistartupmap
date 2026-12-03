import type { ReactNode } from "react";

/** Simple long-form page layout for About / Privacy. */
export function Prose({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-2xl px-4 pb-24 pt-8 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      {intro && <p className="mt-3 text-[17px] leading-relaxed text-muted">{intro}</p>}
      <div className="prose-hsm mt-8">{children}</div>
    </article>
  );
}

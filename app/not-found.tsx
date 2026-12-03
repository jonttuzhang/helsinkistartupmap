import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 pb-24 pt-16 text-center sm:px-6">
      <p className="text-[13px] font-semibold uppercase tracking-wide text-muted">404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">This page isn&apos;t on the map</h1>
      <p className="mt-3 text-muted">The link may be old, or the company may have moved.</p>
      <Link href="/" className="btn-primary mt-8">
        Back to the map
      </Link>
    </div>
  );
}

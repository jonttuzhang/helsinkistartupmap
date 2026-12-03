"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Quiet footer on content pages. The map page is full-screen and has none. */
export function Footer() {
  const pathname = usePathname();
  if (pathname === "/") return null;
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-[13px] text-muted sm:px-6">
        <p>Helsinki Startup Map · No tracking, no ads.</p>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            <li>
              <Link href="/about" className="hover:text-text">
                About
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-text">
                Privacy
              </Link>
            </li>
            <li>
              <Link href="/newsletter" className="hover:text-text">
                Newsletter
              </Link>
            </li>
            <li>
              <Link href="/submit" className="hover:text-text">
                List your company
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}

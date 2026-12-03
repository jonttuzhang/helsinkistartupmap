"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { replaceParams } from "@/lib/use-url";
import { CloseIcon, InfoIcon, LogoMark, MailIcon, MenuIcon, SearchIcon } from "./icons";
import { ThemeToggle } from "./ThemeToggle";

const TABS = [
  { href: "/", label: "Companies" },
  { href: "/jobs", label: "Jobs" },
  { href: "/events", label: "Events" },
] as const;

const SEARCHABLE: Record<string, string> = {
  "/": "Search the map",
  "/jobs": "Search jobs",
  "/events": "Search events",
};

function Tabs({ className = "" }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Sections" className={className}>
      <ul className="flex items-center gap-1 rounded-full bg-surface-2 p-1">
        {TABS.map((t) => {
          const active = pathname === t.href || (t.href === "/" && pathname.startsWith("/company/"));
          return (
            <li key={t.href} className="flex-1">
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-8 items-center justify-center rounded-full px-4 text-sm font-medium transition-colors md:h-9 md:text-[15px] ${
                  active ? "bg-text text-surface" : "text-muted hover:text-text"
                }`}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function SearchField() {
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const inline = pathname in SEARCHABLE;
  const urlQ = inline ? (params.get("q") ?? "") : "";
  const [value, setValue] = useState(urlQ);
  const [seen, setSeen] = useState(`${pathname}?${urlQ}`);
  const inputRef = useRef<HTMLInputElement>(null);

  // Keep the field in sync when the URL changes elsewhere (tab switch, "Clear filters").
  if (seen !== `${pathname}?${urlQ}`) {
    setSeen(`${pathname}?${urlQ}`);
    setValue(urlQ);
  }

  // "/" focuses search, like most map sites.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !/input|textarea|select/i.test(t.tagName) && !t.isContentEditable) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const onChange = (v: string) => {
    setValue(v);
    if (inline) replaceParams({ q: v || null });
  };

  return (
    <form
      role="search"
      className="relative min-w-0 flex-1"
      onSubmit={(e) => {
        e.preventDefault();
        inputRef.current?.blur();
        if (!inline) router.push(value ? `/?q=${encodeURIComponent(value)}` : "/");
      }}
    >
      <SearchIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
      <label htmlFor="site-search" className="sr-only">
        {SEARCHABLE[pathname] ?? "Search the map"}
      </label>
      <input
        ref={inputRef}
        id="site-search"
        type="search"
        autoComplete="off"
        spellCheck={false}
        placeholder={SEARCHABLE[pathname] ?? "Search the map"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && onChange("")}
        className="h-10 w-full rounded-full border border-transparent bg-surface-2 pl-10 pr-4 text-[15px] text-text placeholder:text-muted focus:border-border focus:bg-surface"
      />
    </form>
  );
}

function Bar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setMenuOpen(false);
  }

  return (
    <header
      className={`top-0 z-40 border-b border-border bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/80 md:pointer-events-none md:border-0 md:bg-transparent md:px-4 md:pt-4 md:backdrop-blur-none ${
        // On the map the bar floats over the map; elsewhere it sticks to the top as you scroll.
        pathname === "/" ? "sticky md:absolute md:inset-x-0" : "sticky"
      }`}
    >
      <div className="mx-auto flex h-14 items-center gap-3 px-3 sm:px-4 md:pointer-events-auto md:h-16 md:rounded-2xl md:border md:border-border md:bg-surface/95 md:shadow-float md:backdrop-blur">
        <Link href="/" className="flex shrink-0 items-center gap-2 rounded-lg" aria-label="Helsinki Startup Map, home">
          <LogoMark />
          <span className="hidden text-[15px] font-semibold tracking-tight lg:inline">Helsinki Startup Map</span>
        </Link>
        <div className="flex min-w-0 flex-1 items-center gap-3 md:max-w-md">
          <SearchField />
        </div>
        <Tabs className="hidden md:block" />
        <div className="ml-auto hidden items-center gap-1 md:flex">
          <Link href="/newsletter" className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[15px] font-medium text-muted hover:text-text">
            <MailIcon /> Newsletter
          </Link>
          <Link href="/submit" className="btn-secondary border-2 border-text">
            List your company
          </Link>
          <ThemeToggle />
          <Link href="/about" className="icon-btn" aria-label="About this map" title="About this map">
            <InfoIcon />
          </Link>
        </div>
        <button
          type="button"
          className="icon-btn md:hidden"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={() => setMenuOpen((o) => !o)}
        >
          {menuOpen ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>
      <div className="px-3 pb-2 md:hidden">
        <Tabs />
      </div>
      {menuOpen && (
        <div id="mobile-menu" className="border-t border-border px-3 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            <Link href="/submit" className="btn-primary w-full">
              List your company
            </Link>
            <Link href="/newsletter" className="rounded-xl px-3 py-3 text-[15px] font-medium hover:bg-surface-2">
              Newsletter
            </Link>
            <Link href="/about" className="rounded-xl px-3 py-3 text-[15px] font-medium hover:bg-surface-2">
              About this map
            </Link>
            <div className="flex items-center justify-between rounded-xl px-3 py-1 text-[15px] font-medium">
              Theme <ThemeToggle />
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

export function TopBar() {
  return (
    <Suspense fallback={<div className="h-14 border-b border-border bg-surface md:h-14" />}>
      <Bar />
    </Suspense>
  );
}

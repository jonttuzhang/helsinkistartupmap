"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "../icons";

type Option = { value: string | null; label: string; count?: number };

/**
 * A chip that opens a small menu of radio options. The menu is position: fixed so it is not
 * clipped by the horizontally scrolling chip row. Keyboard: arrows, Home/End, Enter, Escape.
 */
export function Dropdown({
  label,
  value,
  options,
  onChange,
  align = "left",
  neutral = false,
}: {
  label: string;
  value: string | null;
  options: Option[];
  onChange: (v: string | null) => void;
  align?: "left" | "right";
  /** Always show `label` and never look "active" (used for Sort). */
  neutral?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const current = options.find((o) => o.value === value);
  const active = !neutral && value !== null && current?.value !== options[0]?.value;

  // Follow the button when the page or the chip row scrolls, rather than closing.
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      if (!btnRef.current) return;
      const r = btnRef.current.getBoundingClientRect();
      const width = 240;
      const left = align === "right" ? r.right - width : Math.min(r.left, window.innerWidth - width - 8);
      setPos({ top: r.bottom + 6, left: Math.max(8, left) });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, align]);

  useEffect(() => {
    if (!open) return;
    const items = () => Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>("[role=menuitemradio]") ?? []);
    const checked = items().find((el) => el.getAttribute("aria-checked") === "true") ?? items()[0];
    checked?.focus();
    const onDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node) && !btnRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const onMenuKey = (e: React.KeyboardEvent) => {
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>("[role=menuitemradio]") ?? []);
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    const focus = (n: number) => items[(n + items.length) % items.length]?.focus();
    const moves: Record<string, number> = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: items.length - 1 };
    if (e.key in moves) {
      e.preventDefault();
      focus(moves[e.key]!);
    } else if (e.key === "Escape" || e.key === "Tab") {
      if (e.key === "Escape") e.preventDefault();
      setOpen(false);
      btnRef.current?.focus();
    }
  };

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className="chip"
        data-active={active ? "true" : undefined}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        {active && current ? current.label : label}
        <ChevronDown />
      </button>
      {open &&
        pos &&
        // Portal: the chip row is its own stacking context and would trap the menu under panels.
        createPortal(
        <div
          ref={menuRef}
          id={id}
          role="menu"
          aria-label={label}
          onKeyDown={onMenuKey}
          className="panel fixed z-50 max-h-[60vh] w-60 overflow-auto p-1.5"
          style={{ top: pos.top, left: pos.left }}
        >
          {options.map((o) => {
            const checked = o.value === value || (o.value === null && value === null);
            return (
              <button
                key={o.value ?? "__all"}
                type="button"
                role="menuitemradio"
                aria-checked={checked}
                onClick={() => {
                  onChange(o.value);
                  setOpen(false);
                  btnRef.current?.focus();
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[15px] hover:bg-surface-2 focus:bg-surface-2 ${
                  checked ? "font-semibold" : ""
                }`}
              >
                <span className="flex items-center gap-2">
                  <span aria-hidden="true" className={`size-1.5 rounded-full ${checked ? "bg-tram-bright" : "bg-transparent"}`} />
                  {o.label}
                </span>
                {o.count !== undefined && <span className="text-sm tabular-nums text-muted">{o.count}</span>}
              </button>
            );
          })}
        </div>,
          document.body,
        )}
    </>
  );
}

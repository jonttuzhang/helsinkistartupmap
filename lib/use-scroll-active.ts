"use client";

import { useEffect, useRef } from "react";

/** Keep the pressed chip of a horizontally scrolling chip row in view (phones). */
export function useScrollActiveChip<T extends HTMLElement>(dep: unknown) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const row = ref.current;
    const chip = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!row || !chip || row.scrollWidth <= row.clientWidth) return;
    // Scroll only the row (not the page), centring the chip.
    row.scrollTo({ left: chip.offsetLeft - row.clientWidth / 2 + chip.offsetWidth / 2, behavior: "smooth" });
  }, [dep]);
  return ref;
}

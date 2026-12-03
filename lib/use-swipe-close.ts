"use client";

import { useRef } from "react";

/**
 * Touch handlers for a bottom sheet: dragging down by more than `threshold` px closes it.
 * The sheet follows the finger while dragging. Mouse and keyboard users use the close button.
 */
export function useSwipeToClose(onClose: () => void, threshold = 80) {
  const start = useRef<number | null>(null);
  const el = useRef<HTMLElement | null>(null);
  return {
    onTouchStart: (e: React.TouchEvent<HTMLElement>) => {
      const sheet = e.currentTarget.closest<HTMLElement>("[data-sheet]");
      // Only start a drag at the top of the sheet's scroll, so scrolling the content still works.
      if (sheet && sheet.scrollTop > 0) return;
      start.current = e.touches[0]?.clientY ?? null;
      el.current = sheet;
    },
    onTouchMove: (e: React.TouchEvent<HTMLElement>) => {
      if (start.current === null || !el.current) return;
      const dy = Math.max(0, (e.touches[0]?.clientY ?? 0) - start.current);
      el.current.style.transform = dy ? `translateY(${dy}px)` : "";
    },
    onTouchEnd: (e: React.TouchEvent<HTMLElement>) => {
      if (start.current === null || !el.current) return;
      const dy = (e.changedTouches[0]?.clientY ?? 0) - start.current;
      el.current.style.transform = "";
      start.current = null;
      if (dy > threshold) onClose();
    },
  };
}

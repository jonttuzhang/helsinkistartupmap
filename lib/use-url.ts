"use client";

import { useCallback } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Update query params without a server round trip. Next's router stays in sync with
 * history.replaceState, so useSearchParams() re-renders with the new values.
 */
export function useReplaceParams() {
  const pathname = usePathname();
  const params = useSearchParams();
  return useCallback(
    (update: Record<string, string | null> | ((p: URLSearchParams) => string)) => {
      let qs: string;
      if (typeof update === "function") {
        qs = update(new URLSearchParams(params.toString()));
      } else {
        const p = new URLSearchParams(params.toString());
        for (const [k, v] of Object.entries(update)) {
          if (v === null || v === "") p.delete(k);
          else p.set(k, v);
        }
        qs = p.toString() ? `?${p.toString()}` : "";
      }
      window.history.replaceState(null, "", `${pathname}${qs}`);
    },
    [pathname, params],
  );
}

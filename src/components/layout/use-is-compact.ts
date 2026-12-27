"use client";

import { useSyncExternalStore } from "react";

/** Below this width the sidebar is always an icon rail. */
const COMPACT_QUERY = "(max-width: 1024px)";
/** Below this width the sidebar is a drawer opened from the top bar. */
const PHONE_QUERY = "(max-width: 639px)";

function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false
  );
}

export function useIsCompact(): boolean {
  return useMediaQuery(COMPACT_QUERY);
}

export function useIsPhone(): boolean {
  return useMediaQuery(PHONE_QUERY);
}

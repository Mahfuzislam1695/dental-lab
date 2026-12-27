"use client";

import { useSyncExternalStore } from "react";

/** Below this width the sidebar is always an icon rail. */
const COMPACT_QUERY = "(max-width: 1024px)";

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia(COMPACT_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

export function useIsCompact(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(COMPACT_QUERY).matches,
    () => false
  );
}

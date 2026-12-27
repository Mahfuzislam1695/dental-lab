"use client";

import { useSyncExternalStore } from "react";

/** Scroll distance in px after which the header counts as detached from the top. */
const SCROLL_THRESHOLD = 200;

function subscribe(onChange: () => void): () => void {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

export function useIsScrolled(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.scrollY > SCROLL_THRESHOLD,
    () => false
  );
}

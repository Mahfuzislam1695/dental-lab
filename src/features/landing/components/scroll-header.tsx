"use client";

import { cn } from "@/lib/utils";

import { useIsScrolled } from "../use-is-scrolled";

/** Fixed top bar that turns translucent and gains a shadow once the page scrolls. */
export function ScrollHeader({ children }: { children: React.ReactNode }) {
  const isScrolled = useIsScrolled();

  return (
    <header
      className={cn(
        "fixed top-0 z-100000 flex w-full justify-center",
        isScrolled ? "bg-white/75 shadow-nav backdrop-blur-[10px]" : "bg-surface"
      )}
    >
      {children}
    </header>
  );
}

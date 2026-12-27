"use client";

import { cn } from "@/lib/utils";

import { LottiePlayer } from "./lottie-player";

interface ToothLoaderProps {
  /** Fills the viewport; used while the session is being resolved. */
  fullScreen?: boolean;
  className?: string;
}

/** The animated tooth shown while a page is getting ready. */
export function ToothLoader({ fullScreen = false, className }: ToothLoaderProps) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className={cn(
        "flex items-center justify-center",
        fullScreen ? "h-screen" : "h-70",
        className
      )}
    >
      <LottiePlayer
        src="/assets/lottie/loading-teeth.json"
        autoplay
        loop
        aria-hidden
        className="size-64 max-w-full"
      />
    </div>
  );
}

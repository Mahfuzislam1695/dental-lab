"use client";

import dynamic from "next/dynamic";

/**
 * The Lottie engine works on the DOM as soon as its module loads, so it is
 * loaded in the browser only. Nothing is rendered until the player is ready.
 *
 * Usage: `<LottiePlayer src="/assets/lottie/file.json" autoplay loop className="size-64" />`.
 * The animation fills its element, so always give it a size.
 */
export const LottiePlayer = dynamic(
  () => import("lottie-react").then((module) => module.LottieSvg),
  { ssr: false }
);

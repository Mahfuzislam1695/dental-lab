import { cn } from "@/lib/utils";

import type { Feature } from "../content";

/** Icon tiles rotate through four colour families so the grid is easy to scan. */
const TILES = [
  "bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
  "bg-sky-100 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300",
  "bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300",
  "bg-rose-100 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300",
];

export function FeatureCard({ feature, index }: { feature: Feature; index: number }) {
  const Icon = feature.icon;

  return (
    <li className="rounded-2xl border border-rule bg-surface p-7 text-left shadow-paper transition-[box-shadow,translate] hover:-translate-y-1 hover:shadow-paper-raised motion-reduce:hover:translate-y-0">
      <span
        className={cn(
          "flex size-12 items-center justify-center rounded-xl",
          TILES[index % TILES.length]
        )}
      >
        <Icon aria-hidden strokeWidth={1.75} className="size-6" />
      </span>
      <h3 className="mt-5 text-xl font-semibold tracking-tight text-ink">{feature.title}</h3>
      <p className="mt-2 text-label">{feature.description}</p>
    </li>
  );
}

import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** Colour families of the dashboard figures. Each names a meaning, not a decoration. */
const TONES = {
  blue: {
    icon: "bg-sky-100 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300",
    bar: "bg-sky-500",
  },
  amber: {
    icon: "bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300",
    bar: "bg-amber-500",
  },
  red: {
    icon: "bg-rose-100 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300",
    bar: "bg-rose-500",
  },
  green: {
    icon: "bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
    bar: "bg-emerald-500",
  },
} as const;

export type StatTone = keyof typeof TONES;

interface StatCardProps {
  title: string;
  value: number;
  icon: LucideIcon;
  tone: StatTone;
  /** One line of context under the number. */
  hint: string;
  /** Shows the matching orders in the list below. */
  onSelect: () => void;
}

/** One figure of the dashboard. Pressing it filters the order list to those orders. */
export function StatCard({ title, value, icon: Icon, tone, hint, onSelect }: StatCardProps) {
  const { icon, bar } = TONES[tone];

  return (
    <button
      type="button"
      onClick={onSelect}
      className="group relative flex items-start justify-between gap-3 overflow-hidden rounded-2xl border border-rule bg-surface p-5 text-left shadow-paper transition-[box-shadow,translate,border-color] hover:-translate-y-0.5 hover:border-strong/20 hover:shadow-paper-raised focus-visible:outline-2 focus-visible:outline-ring motion-reduce:hover:translate-y-0"
    >
      <span aria-hidden className={cn("absolute inset-y-0 left-0 w-1", bar)} />
      <span className="min-w-0">
        <span className="block text-sm font-medium text-label">{title}</span>
        <span className="mt-1 block font-heading text-4xl leading-none font-semibold text-ink tabular-nums">
          {value}
        </span>
        <span className="mt-2 block text-xs text-label group-hover:text-ink-soft">{hint}</span>
      </span>
      <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl", icon)}>
        <Icon aria-hidden strokeWidth={1.75} className="size-5.5" />
      </span>
    </button>
  );
}

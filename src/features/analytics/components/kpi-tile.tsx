import { ArrowDownRight, ArrowUpRight, Minus, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** How a figure moved against the month before. */
export interface KpiDelta {
  /** Signed text, e.g. `+2` or `-$40.00`. */
  text: string;
  direction: "up" | "down" | "flat";
  /** What it is compared with, e.g. `vs November 2026`. */
  comparedWith: string;
}

interface KpiTileProps {
  label: string;
  /** The formatted figure. */
  value: string;
  /** Says what the figure covers, or why it is missing. */
  hint: string;
  icon: LucideIcon;
  delta?: KpiDelta;
  /** A share from 0 to 1 drawn as a bar under the figure. */
  meter?: number | null;
}

const DELTA_ICONS = { up: ArrowUpRight, down: ArrowDownRight, flat: Minus };

/** One headline figure of the analytics page. */
export function KpiTile({ label, value, hint, icon: Icon, delta, meter }: KpiTileProps) {
  const DeltaIcon = delta ? DELTA_ICONS[delta.direction] : null;

  return (
    <div className="flex flex-col rounded-2xl border border-rule bg-surface p-5 text-left shadow-paper">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-label">{label}</p>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-pale-button text-brand-fg">
          <Icon aria-hidden strokeWidth={1.75} className="size-4.5" />
        </span>
      </div>
      <p className="mt-2 font-heading text-[1.7rem] leading-none font-semibold text-ink tabular-nums">
        {value}
      </p>
      {typeof meter === "number" && (
        <div aria-hidden className="mt-3 h-1.5 overflow-hidden rounded-full bg-tile">
          <div
            className="h-full rounded-full bg-chart-series"
            style={{ width: `${Math.round(meter * 100)}%` }}
          />
        </div>
      )}
      {delta && DeltaIcon && (
        <p className="mt-3 flex flex-wrap items-center gap-x-1.5 text-xs text-label">
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-mono font-semibold",
              delta.direction === "flat" ? "bg-tile text-ink-soft" : "bg-pale-button text-ink"
            )}
          >
            <DeltaIcon aria-hidden className="size-3.5" />
            {delta.text}
          </span>
          {delta.comparedWith}
        </p>
      )}
      <p className={cn("text-xs text-label", delta ? "mt-1" : "mt-3")}>{hint}</p>
    </div>
  );
}

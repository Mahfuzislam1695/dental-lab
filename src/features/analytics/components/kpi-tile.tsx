import type { LucideIcon } from "lucide-react";

interface KpiTileProps {
  label: string;
  /** The formatted figure. */
  value: string;
  /** Says what the figure covers, or why it is missing. */
  hint: string;
  icon: LucideIcon;
}

/** One headline figure of the analytics page. */
export function KpiTile({ label, value, hint, icon: Icon }: KpiTileProps) {
  return (
    <div className="flex justify-between gap-2 rounded-2xl bg-surface p-4">
      <div className="min-w-0 text-left">
        <p className="text-base font-bold">{label}</p>
        <p className="text-2xl font-bold">{value}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <Icon aria-hidden strokeWidth={1.25} className="size-14 shrink-0 text-brand-fg" />
    </div>
  );
}

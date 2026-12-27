import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: number;
  icon: LucideIcon;
}

/** One figure of the dashboard: a small label, the number, and an icon that names it at a glance. */
export function StatCard({ title, value, icon: Icon }: StatCardProps) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-2xl border border-rule bg-surface p-5 shadow-paper">
      <div className="min-w-0 text-left">
        <p className="font-mono text-xs tracking-wider text-label uppercase">{title}</p>
        <p className="mt-2 font-heading text-4xl leading-none font-semibold text-ink tabular-nums">
          {value}
        </p>
      </div>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-pale-button text-brand-fg">
        <Icon aria-hidden strokeWidth={1.75} className="size-5.5" />
      </span>
    </div>
  );
}

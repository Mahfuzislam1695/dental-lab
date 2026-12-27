import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: number;
  icon: LucideIcon;
}

export function StatCard({ title, value, icon: Icon }: StatCardProps) {
  return (
    <div className="flex justify-between rounded-2xl bg-surface p-4">
      <div className="text-left font-bold">
        <p className="text-base">{title}</p>
        <p className="text-2xl">{value}</p>
      </div>
      <Icon aria-hidden strokeWidth={1.25} className="size-14 text-brand-fg" />
    </div>
  );
}

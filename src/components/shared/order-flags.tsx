import { TriangleAlert, Zap } from "lucide-react";

import { cn } from "@/lib/utils";

const flagClass =
  "inline-flex h-6 items-center gap-1 rounded-full bg-rush-bg px-2.5 text-xs font-medium whitespace-nowrap text-rush";

/** Marks an order placed at rush priority. */
export function RushBadge({ className }: { className?: string }) {
  return (
    <span className={cn(flagClass, className)}>
      <Zap aria-hidden className="size-3.5" />
      Rush
    </span>
  );
}

/** Marks an order whose due day has passed without a delivery. */
export function OverdueBadge({ className }: { className?: string }) {
  return (
    <span className={cn(flagClass, className)}>
      <TriangleAlert aria-hidden className="size-3.5" />
      Overdue
    </span>
  );
}

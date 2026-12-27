import { isLimitReached } from "@/config/plans";
import { cn } from "@/lib/utils";

interface UsageMeterProps {
  /** What is counted, e.g. "Employees". */
  label: string;
  used: number;
  /** The plan's limit; `null` means unlimited. */
  limit: number | null;
}

/** How much of one plan limit is used, with a bar that turns red once the limit is reached. */
export function UsageMeter({ label, used, limit }: UsageMeterProps) {
  const reached = isLimitReached(limit, used);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium text-ink">{label}</span>
        <span className={cn("font-semibold", reached ? "text-inactive" : "text-ink")}>
          {limit === null ? `${used} · Unlimited` : `${used} of ${limit}`}
        </span>
      </div>
      {limit !== null && (
        <div
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={limit}
          aria-valuenow={Math.min(used, limit)}
          aria-valuetext={`${used} of ${limit}`}
          className="mt-2 h-2 overflow-hidden rounded-full bg-tile"
        >
          <div
            className={cn("h-full rounded-full", reached ? "bg-inactive" : "bg-chart-series")}
            style={{ width: `${limit === 0 ? 100 : Math.min(100, (used / limit) * 100)}%` }}
          />
        </div>
      )}
      <p className={cn("mt-1.5 text-xs", reached ? "font-medium text-inactive" : "text-label")}>
        {limit === null
          ? "No limit on this plan"
          : reached
            ? "Limit reached. A larger plan raises it."
            : `${limit - used} left`}
      </p>
    </div>
  );
}

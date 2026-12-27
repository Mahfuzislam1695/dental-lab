import { cn } from "@/lib/utils";

export interface DetailItem {
  label: string;
  value: React.ReactNode;
}

/** Label and value pairs in two columns: grey label on the left, value on the right. */
export function DetailList({ items, className }: { items: DetailItem[]; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-2 gap-x-4 gap-y-1 text-sm font-medium", className)}>
      {items.map(({ label, value }) => (
        <div key={label} className="col-span-2 grid grid-cols-subgrid">
          <dt className="min-w-0 pb-2 wrap-anywhere text-detail-label">{label}</dt>
          <dd className="min-w-0 wrap-anywhere text-ink-soft">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Label and value pairs stacked, the label small above its value: for narrow summary columns. */
export function DetailStack({ items, className }: { items: DetailItem[]; className?: string }) {
  return (
    <dl className={cn("flex flex-col gap-3", className)}>
      {items.map(({ label, value }) => (
        <div key={label} className="min-w-0">
          <dt className="font-mono text-[11px] tracking-wider text-detail-label uppercase">
            {label}
          </dt>
          <dd className="mt-0.5 font-medium wrap-anywhere text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A measurement with its unit, or nothing when it was not filled in. */
export function withUnit(value: string | undefined, unit: string): string {
  return value ? `${value}${unit}` : "";
}

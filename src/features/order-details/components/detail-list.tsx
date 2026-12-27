import { cn } from "@/lib/utils";

export interface DetailItem {
  label: string;
  value: React.ReactNode;
}

/** Label and value pairs in two columns: grey label on the left, value on the right. */
export function DetailList({ items, className }: { items: DetailItem[]; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-2 gap-x-4 gap-y-2 font-medium", className)}>
      {items.map(({ label, value }) => (
        <div key={label} className="col-span-2 grid grid-cols-subgrid">
          <dt className="min-w-0 pb-2 wrap-anywhere text-detail-label">{label}</dt>
          <dd className="min-w-0 wrap-anywhere text-ink-soft">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A measurement with its unit, or nothing when it was not filled in. */
export function withUnit(value: string | undefined, unit: string): string {
  return value ? `${value}${unit}` : "";
}

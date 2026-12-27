/** Shown where a figure cannot be computed yet. */
export const NO_VALUE = "–";

/** `3.25` → `3.3 days`. */
export function formatDays(days: number | null): string {
  if (days === null) return NO_VALUE;
  const rounded = Math.round(days * 10) / 10;
  return `${rounded.toLocaleString("en-US")} ${rounded === 1 ? "day" : "days"}`;
}

/** A share from 0 to 1 as a whole percentage: `0.875` → `88%`. */
export function formatRate(rate: number | null): string {
  if (rate === null) return NO_VALUE;
  return `${Math.round(rate * 100)}%`;
}

/** `1284` → `1,284`. */
export function formatCount(value: number): string {
  return value.toLocaleString("en-US");
}

/** Cents as a short amount for an axis tick: `1250000` → `$12.5K`. */
export function formatCompactMoney(cents: number, currency: string = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(cents / 100);
}

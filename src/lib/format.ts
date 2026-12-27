import { format } from "date-fns";

/** `05 Jan 2025` — the date format used across tables and cards. */
export function formatDate(value: string | number | Date): string {
  return format(new Date(value), "dd MMM yyyy");
}

/** `January 5, 2025` — used for the day separators in the order chat. */
export function formatLongDate(value: string | number | Date): string {
  return format(new Date(value), "MMMM d, yyyy");
}

/** `09:41 AM` */
export function formatTime(value: string | number | Date): string {
  return format(new Date(value), "hh:mm a");
}

/** `05 Jan 2025, 09:41 AM` */
export function formatDateTime(value: string | number | Date): string {
  return format(new Date(value), "dd MMM yyyy, hh:mm a");
}

/** A calendar day as `yyyy-MM-dd`, the form due dates are stored in. */
export function toDateKey(value: string | number | Date): string {
  return format(new Date(value), "yyyy-MM-dd");
}

/** Amounts are stored in cents: `12050` → `$120.50`. */
export function formatMoney(cents: number, currency: string = "USD"): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);
}

/** Whole and fractional units typed by a person → cents. `"120.5"` → `12050`. */
export function toCents(amount: string | number): number {
  return Math.round(Number(amount) * 100);
}

/** Cents → the plain number a price input shows. `12050` → `"120.50"`. */
export function fromCents(cents: number): string {
  return (cents / 100).toFixed(2);
}

const FILE_SIZE_UNITS = ["B", "KB", "MB", "GB"] as const;

/** `1536` → `1.5 KB` */
export function formatFileSize(bytes: number): string {
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < FILE_SIZE_UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${unit === 0 ? value : value.toFixed(1)} ${FILE_SIZE_UNITS[unit]}`;
}

/**
 * A stored day (`yyyy-MM-dd`) as `05 Jan 2025`. Read as local midnight: a bare
 * date string would be parsed as UTC and show the day before west of Greenwich.
 */
export function formatDateKey(dateKey: string): string {
  return formatDate(`${dateKey}T00:00`);
}

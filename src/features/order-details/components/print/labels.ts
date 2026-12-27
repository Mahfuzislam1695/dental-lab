import type { OrderPriority } from "@/types/order";

/** Priority as printed on the work ticket; rush is upper case so it stands out on paper. */
export const PRIORITY_LABELS: Record<OrderPriority, string> = {
  standard: "Standard",
  rush: "RUSH",
};

/** Shown where a printed field has no value. */
export const BLANK = "—";

import { addBusinessDays } from "date-fns";

import { toDateKey } from "@/lib/format";
import type { Order, OrderPriority, OrderStatus } from "@/types/order";
import type { Product } from "@/types/product";

/** Turnaround used when none of the ordered products is known any more. */
const FALLBACK_TURNAROUND_DAYS = 5;

/**
 * Working days the service lab needs for an order: the longest turnaround
 * among its products. Rush work halves that, rounded up.
 */
export function getTurnaroundDays(
  productIds: readonly string[],
  products: readonly Product[],
  priority: OrderPriority
): number {
  const days = products
    .filter((product) => productIds.includes(product._id))
    .map((product) => product.turnaroundDays);
  const standard = days.length > 0 ? Math.max(...days) : FALLBACK_TURNAROUND_DAYS;
  return priority === "rush" ? Math.max(1, Math.ceil(standard / 2)) : standard;
}

/** The first day (`yyyy-MM-dd`) an order placed on `today` can be due. */
export function getEarliestDueDate(turnaroundDays: number, today: Date): string {
  return toDateKey(addBusinessDays(today, turnaroundDays));
}

const FINISHED_STATUSES: readonly OrderStatus[] = ["DELIVERED", "COMPLETED", "CANCELLED"];

/** True when the due day has passed and the work has not been delivered. */
export function isOverdue(order: Pick<Order, "dueDate" | "status">, today: Date): boolean {
  return !FINISHED_STATUSES.includes(order.status) && order.dueDate < toDateKey(today);
}

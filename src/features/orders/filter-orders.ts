import type { Order, OrderStatus } from "@/types/order";

import { isOverdue } from "./due-date";

export type OrderStatusFilter = "all" | OrderStatus;

export const ORDER_SORTS = ["orderId", "updatedAt", "dueDate", "patientFirstName"] as const;

export type OrderSort = (typeof ORDER_SORTS)[number];

export const isOrderSort = (value: unknown): value is OrderSort =>
  (ORDER_SORTS as readonly unknown[]).includes(value);

/** Narrows the list to orders that need attention. */
export const ORDER_FLAGS = ["all", "rush", "overdue"] as const;

export type OrderFlagFilter = (typeof ORDER_FLAGS)[number];

export const isOrderFlag = (value: unknown): value is OrderFlagFilter =>
  (ORDER_FLAGS as readonly unknown[]).includes(value);

interface OrderFilters {
  status: OrderStatusFilter;
  flag: OrderFlagFilter;
  search: string;
  sort: OrderSort;
  /** Service labs never see patient names, so they cannot search or sort by them. */
  includePatient: boolean;
  /** The current day, which decides what is overdue. */
  today: Date;
}

export function getPatientName({
  prescriptionDetails,
}: Pick<Order, "prescriptionDetails">): string {
  return `${prescriptionDetails.patientFirstName} ${prescriptionDetails.patientLastName}`.trim();
}

const COMPARATORS: Record<OrderSort, (a: Order, b: Order) => number> = {
  orderId: (a, b) => a.orderId - b.orderId,
  updatedAt: (a, b) => Date.parse(a.updatedAt) - Date.parse(b.updatedAt),
  // Day keys sort as text; the order number settles orders due on the same day.
  dueDate: (a, b) => a.dueDate.localeCompare(b.dueDate) || a.orderId - b.orderId,
  patientFirstName: (a, b) => getPatientName(a).localeCompare(getPatientName(b)),
};

/** The dashboard's status and attention filters, search and sort applied to a list of orders. */
export function filterOrders(
  orders: Order[],
  { status, flag, search, sort, includePatient, today }: OrderFilters
): Order[] {
  const term = search.trim().toLowerCase();
  const compare = COMPARATORS[!includePatient && sort === "patientFirstName" ? "orderId" : sort];

  return orders
    .filter((order) => status === "all" || order.status === status)
    .filter(
      (order) =>
        flag === "all" || (flag === "rush" ? order.priority === "rush" : isOverdue(order, today))
    )
    .filter(
      (order) =>
        String(order.orderId).includes(term) ||
        (includePatient && getPatientName(order).toLowerCase().includes(term))
    )
    .sort(compare);
}

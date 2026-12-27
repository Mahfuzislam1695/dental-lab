import { addDays, differenceInCalendarDays, parseISO } from "date-fns";

import { toDateKey } from "@/lib/format";
import type { Order, OrderStatus } from "@/types/order";

import { isOverdue } from "./due-date";

/** Statuses in which the service lab still has work to do. */
const OPEN_STATUSES: readonly OrderStatus[] = ["ASSIGNED", "PENDING", "IN PROCESS"];

export const isOpenOrder = (order: Pick<Order, "status">): boolean =>
  OPEN_STATUSES.includes(order.status);

/** Whole days from `today` to the due day; negative once it has passed. */
export function getDaysUntilDue(dueDate: string, today: Date): number {
  return differenceInCalendarDays(parseISO(dueDate), parseISO(toDateKey(today)));
}

/** The due day in words, e.g. "Due in 3 days", "Due today", "2 days late". */
export function describeDue(order: Pick<Order, "dueDate" | "status">, today: Date): string {
  const days = getDaysUntilDue(order.dueDate, today);
  if (!isOpenOrder(order)) return "";
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  if (days > 1) return `Due in ${days} days`;
  return days === -1 ? "1 day late" : `${-days} days late`;
}

export type AttentionReason = "overdue" | "accept" | "start" | "rush" | "dueSoon";

export const ATTENTION_LABELS: Record<AttentionReason, string> = {
  overdue: "Overdue",
  accept: "Waiting for your acceptance",
  start: "Waiting to be started",
  rush: "Rush",
  dueSoon: "Due soon",
};

export interface AttentionItem {
  order: Order;
  reason: AttentionReason;
}

/** Days before the due day from which an open order counts as "due soon". */
const DUE_SOON_DAYS = 2;

/** Most urgent first. */
const REASON_ORDER: readonly AttentionReason[] = ["overdue", "accept", "start", "rush", "dueSoon"];

function getReason(order: Order, forServiceLab: boolean, today: Date): AttentionReason | null {
  if (isOverdue(order, today)) return "overdue";
  // The client lab has to accept delivered work; the service lab has to start assigned work.
  if (!forServiceLab && order.status === "DELIVERED") return "accept";
  if (forServiceLab && order.status === "ASSIGNED") return "start";
  if (!isOpenOrder(order)) return null;
  if (order.priority === "rush") return "rush";
  return getDaysUntilDue(order.dueDate, today) <= DUE_SOON_DAYS ? "dueSoon" : null;
}

/**
 * The orders somebody should look at now, each with its main reason: most
 * urgent reason first, and the earliest due day first within a reason.
 */
export function getAttentionItems(
  orders: readonly Order[],
  forServiceLab: boolean,
  today: Date
): AttentionItem[] {
  return orders
    .flatMap((order) => {
      const reason = getReason(order, forServiceLab, today);
      return reason ? [{ order, reason }] : [];
    })
    .sort(
      (a, b) =>
        REASON_ORDER.indexOf(a.reason) - REASON_ORDER.indexOf(b.reason) ||
        a.order.dueDate.localeCompare(b.order.dueDate) ||
        a.order.orderId - b.order.orderId
    );
}

export interface DueDay {
  /** `yyyy-MM-dd`. */
  dateKey: string;
  date: Date;
  /** Open orders due on this day. */
  count: number;
}

/** The coming `days` days, today first, each with the number of open orders due on it. */
export function getDueDays(orders: readonly Order[], days: number, today: Date): DueDay[] {
  return Array.from({ length: days }, (_, offset) => {
    const date = addDays(today, offset);
    const dateKey = toDateKey(date);
    return {
      dateKey,
      date,
      count: orders.filter((order) => isOpenOrder(order) && order.dueDate === dateKey).length,
    };
  });
}

/** How many open orders are due within the next `days` days, today included. */
export function countDueWithin(orders: readonly Order[], days: number, today: Date): number {
  return orders.filter((order) => {
    const left = getDaysUntilDue(order.dueDate, today);
    return isOpenOrder(order) && left >= 0 && left <= days;
  }).length;
}

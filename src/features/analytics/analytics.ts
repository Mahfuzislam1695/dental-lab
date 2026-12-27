import { format, startOfMonth, subMonths } from "date-fns";

import { toDateKey } from "@/lib/format";
import { ORDER_STATUSES, type Order, type OrderStatus } from "@/types/order";

const MS_PER_DAY = 86_400_000;

/** How many months the monthly series cover, the current month included. */
export const ANALYTICS_MONTHS = 6;

/** Periods the monthly charts can cover, in months. */
export const ANALYTICS_PERIODS = [3, 6, 12] as const;

export type AnalyticsPeriod = (typeof ANALYTICS_PERIODS)[number];

/** The latest month of a series against the month before it. */
export interface MonthChange {
  current: number;
  previous: number;
  /** Full name of the earlier month, e.g. `November 2026`. */
  previousName: string;
}

/** Compares the last two months of a series; `null` when it has fewer than two. */
export function getMonthChange(
  series: readonly (MonthBucket & { value: number })[]
): MonthChange | null {
  const current = series.at(-1);
  const previous = series.at(-2);
  if (!current || !previous) return null;
  return { current: current.value, previous: previous.value, previousName: previous.name };
}

/** One calendar month of a monthly series. */
export interface MonthBucket {
  /** `yyyy-MM`, unique within a series. */
  key: string;
  /** Short name for an axis tick, e.g. `Jul`. */
  label: string;
  /** Full name, e.g. `July 2026`. */
  name: string;
}

export interface MonthCount extends MonthBucket {
  count: number;
}

export interface MonthRevenue extends MonthBucket {
  /** Amount charged in cents. */
  amount: number;
}

export interface StatusCount {
  status: OrderStatus;
  count: number;
}

export interface ServiceCount {
  productName: string;
  /** Teeth or arches the product was ordered for. */
  units: number;
}

const monthKey = (value: string | Date): string => format(new Date(value), "yyyy-MM");

/** The last `months` calendar months up to and including the month of `now`, oldest first. */
function lastMonths(now: Date, months: number): MonthBucket[] {
  const current = startOfMonth(now);
  return Array.from({ length: months }, (_, index) => {
    const month = subMonths(current, months - 1 - index);
    return { key: monthKey(month), label: format(month, "MMM"), name: format(month, "MMMM yyyy") };
  });
}

/** Sums `valueOf` over the orders created in each of the last `months` months. */
function totalsPerMonth(
  orders: readonly Order[],
  now: Date,
  months: number,
  valueOf: (order: Order) => number
): (MonthBucket & { total: number })[] {
  const totals = new Map<string, number>();
  for (const order of orders) {
    const key = monthKey(order.createdAt);
    totals.set(key, (totals.get(key) ?? 0) + valueOf(order));
  }
  return lastMonths(now, months).map((bucket) => ({
    ...bucket,
    total: totals.get(bucket.key) ?? 0,
  }));
}

/** Orders placed in each of the last months, cancelled ones included. Empty months count 0. */
export function ordersPerMonth(
  orders: readonly Order[],
  now: Date,
  months: number = ANALYTICS_MONTHS
): MonthCount[] {
  return totalsPerMonth(orders, now, months, () => 1).map(({ total, ...bucket }) => ({
    ...bucket,
    count: total,
  }));
}

/**
 * Amount charged in each of the last months, in cents. Payment is taken when
 * the order is placed, so an order counts in the month it was created.
 * Cancelled orders are refunded and left out.
 */
export function revenuePerMonth(
  orders: readonly Order[],
  now: Date,
  months: number = ANALYTICS_MONTHS
): MonthRevenue[] {
  return totalsPerMonth(orders, now, months, (order) =>
    order.status === "CANCELLED" ? 0 : order.paymentInfo.amount
  ).map(({ total, ...bucket }) => ({ ...bucket, amount: total }));
}

/** Number of orders in every status, in the order of `ORDER_STATUSES`. */
export function countByStatus(orders: readonly Order[]): StatusCount[] {
  const counts = new Map<OrderStatus, number>();
  for (const order of orders) counts.set(order.status, (counts.get(order.status) ?? 0) + 1);
  return ORDER_STATUSES.map((status) => ({ status, count: counts.get(status) ?? 0 }));
}

/** Orders that still need work: neither completed nor cancelled. */
export function countOpenOrders(orders: readonly Order[]): number {
  return orders.filter((order) => order.status !== "COMPLETED" && order.status !== "CANCELLED")
    .length;
}

type CompletedOrder = Order & { completedAt: string };

const isCompleted = (order: Order): order is CompletedOrder =>
  order.status === "COMPLETED" && order.completedAt !== null;

/** Mean time from creation to completion in days; `null` without completed orders. */
export function averageTurnaroundDays(orders: readonly Order[]): number | null {
  const completed = orders.filter(isCompleted);
  if (completed.length === 0) return null;
  const totalMs = completed.reduce(
    (sum, order) => sum + (Date.parse(order.completedAt) - Date.parse(order.createdAt)),
    0
  );
  return totalMs / completed.length / MS_PER_DAY;
}

/**
 * Share (0 to 1) of completed orders that were completed on or before their
 * due date; `null` without completed orders that have a due date.
 */
export function onTimeRate(orders: readonly Order[]): number | null {
  const completed = orders.filter(isCompleted).filter((order) => order.dueDate !== "");
  if (completed.length === 0) return null;
  const onTime = completed.filter((order) => toDateKey(order.completedAt) <= order.dueDate);
  return onTime.length / completed.length;
}

/** The most ordered products by units, largest first; ties sort by name. */
export function topServices(orders: readonly Order[], limit: number = 5): ServiceCount[] {
  const units = new Map<string, number>();
  for (const order of orders) {
    for (const { productName } of order.serviceDetails) {
      if (productName) units.set(productName, (units.get(productName) ?? 0) + 1);
    }
  }
  return Array.from(units, ([productName, count]) => ({ productName, units: count }))
    .sort((a, b) => b.units - a.units || a.productName.localeCompare(b.productName))
    .slice(0, limit);
}

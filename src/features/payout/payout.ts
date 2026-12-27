import { toCsv } from "@/lib/csv";
import { formatDate, fromCents } from "@/lib/format";
import type { Order } from "@/types/order";

export interface PayoutCriteria {
  /** Calendar year the order was completed in; `null` covers every year. */
  year: number | null;
  /** Month of completion, 1 (January) to 12; `null` covers the whole year. */
  month: number | null;
  /** `_id` of a client or service lab; `null` covers every lab. */
  labId: string | null;
}

/** Amounts in cents. */
export interface PayoutTotals {
  total: number;
  /** The report's 10 % line. */
  tenPercent: number;
  /** "Actual Total": the total plus its 10 %. */
  actualTotal: number;
}

const TEN_PERCENT = 0.1;

/** The moment an order was accepted, the report's "COMPLETE DATE". */
export function getCompletedAt(order: Pick<Order, "completedAt" | "updatedAt">): string {
  return order.completedAt ?? order.updatedAt;
}

function isCompletedIn(order: Order, year: number | null, month: number | null): boolean {
  const completedAt = new Date(getCompletedAt(order));
  return (
    (year === null || completedAt.getFullYear() === year) &&
    (month === null || completedAt.getMonth() + 1 === month)
  );
}

/** True for the client lab that placed the order and the service lab that carried it out. */
function involvesLab(order: Order, labId: string): boolean {
  return order.labId === labId || order.serviceId === labId;
}

/** The report's year, month and lab filters applied to the completed orders. */
export function filterPayoutOrders(
  orders: Order[],
  { year, month, labId }: PayoutCriteria
): Order[] {
  return orders.filter(
    (order) => isCompletedIn(order, year, month) && (labId === null || involvesLab(order, labId))
  );
}

export function getPayoutTotal(orders: readonly Order[]): number {
  return orders.reduce((total, order) => total + order.paymentInfo.amount, 0);
}

/** Rounded to whole cents. */
export function getTenPercent(total: number): number {
  return Math.round(total * TEN_PERCENT);
}

export function getActualTotal(total: number): number {
  return total + getTenPercent(total);
}

export function getPayoutTotals(orders: readonly Order[]): PayoutTotals {
  const total = getPayoutTotal(orders);
  return {
    total,
    tenPercent: getTenPercent(total),
    actualTotal: getActualTotal(total),
  };
}

/** What the listed orders of one service lab add up to. Amounts in cents. */
export interface LabPayout {
  /** `_id` of the service lab. */
  labId: string;
  orderCount: number;
  total: number;
  /** Part of the total already marked as paid out. */
  paid: number;
  /** Part of the total still to be paid out. */
  unpaid: number;
}

/** One line per service lab that carried out any of the orders, largest total first. */
export function groupByServiceLab(orders: readonly Order[]): LabPayout[] {
  const labs = new Map<string, LabPayout>();
  for (const order of orders) {
    const lab = labs.get(order.serviceId) ?? {
      labId: order.serviceId,
      orderCount: 0,
      total: 0,
      paid: 0,
      unpaid: 0,
    };
    const { amount } = order.paymentInfo;
    lab.orderCount += 1;
    lab.total += amount;
    if (order.payout.status === "paid") lab.paid += amount;
    else lab.unpaid += amount;
    labs.set(order.serviceId, lab);
  }
  return [...labs.values()].sort((a, b) => b.total - a.total);
}

/** The report as a spreadsheet. `getLabName` turns a lab `_id` into its name. */
export function payoutToCsv(
  orders: readonly Order[],
  getLabName: (labId: string) => string
): string {
  return toCsv(orders, [
    { header: "Order ID", value: (order) => order.orderId },
    { header: "Client lab", value: (order) => getLabName(order.labId) },
    { header: "Service lab", value: (order) => getLabName(order.serviceId) },
    { header: "Completed", value: (order) => formatDate(getCompletedAt(order)) },
    { header: "Amount", value: (order) => fromCents(order.paymentInfo.amount) },
    { header: "Currency", value: (order) => order.paymentInfo.currency },
    { header: "Payout", value: (order) => order.payout.status },
    {
      header: "Paid out on",
      value: (order) => (order.payout.paidAt ? formatDate(order.payout.paidAt) : ""),
    },
  ]);
}

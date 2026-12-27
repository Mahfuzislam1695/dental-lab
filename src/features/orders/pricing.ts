import type { OrderPriority, ServiceDetail } from "@/types/order";

/** The part of an ordered service that decides what it costs. */
export type PricedService = Pick<ServiceDetail, "productId" | "productName" | "unitPrice">;

export interface PriceLine {
  productId: string;
  productName: string;
  /** Number of teeth or arches ordered for this product. */
  quantity: number;
  /** Price per unit in cents. */
  unitPrice: number;
  total: number;
}

export interface OrderQuote {
  lines: PriceLine[];
  subtotal: number;
  /** Rush surcharge in cents; 0 at standard priority. */
  rushFee: number;
  total: number;
}

/** One line per ordered product, in the order the products were first added. */
export function getPriceLines(services: readonly PricedService[]): PriceLine[] {
  const lines = new Map<string, PriceLine>();
  for (const { productId, productName, unitPrice } of services) {
    const line = lines.get(productId) ?? {
      productId,
      productName,
      quantity: 0,
      unitPrice,
      total: 0,
    };
    line.quantity += 1;
    line.total = line.quantity * line.unitPrice;
    lines.set(productId, line);
  }
  return [...lines.values()];
}

/** Rush work costs a percentage of the subtotal on top, rounded to whole cents. */
export function getRushFee(
  subtotal: number,
  priority: OrderPriority,
  rushFeePercent: number
): number {
  return priority === "rush" ? Math.round((subtotal * rushFeePercent) / 100) : 0;
}

/** Everything the checkout shows: lines, subtotal, rush surcharge and the amount to pay. */
export function getOrderQuote(
  services: readonly PricedService[],
  priority: OrderPriority,
  rushFeePercent: number
): OrderQuote {
  const lines = getPriceLines(services);
  const subtotal = lines.reduce((sum, line) => sum + line.total, 0);
  const rushFee = getRushFee(subtotal, priority, rushFeePercent);
  return { lines, subtotal, rushFee, total: subtotal + rushFee };
}

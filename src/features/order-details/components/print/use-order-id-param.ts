"use client";

import { useParams } from "next/navigation";

/** The order number of the current URL, or `NaN` when it is not a number. */
export function useOrderIdParam(): number {
  const { orderId } = useParams<{ orderId: string }>();
  return /^\d+$/.test(orderId) ? Number(orderId) : Number.NaN;
}

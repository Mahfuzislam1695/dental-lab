"use client";

import { useParams } from "next/navigation";

import { OrderDetailsPage } from "./order-details-page";

/** Reads the order number from the URL. Rendered below the auth gate, so never prerendered. */
export function OrderDetailsRoute() {
  const { orderId } = useParams<{ orderId: string }>();
  return <OrderDetailsPage orderId={/^\d+$/.test(orderId) ? Number(orderId) : Number.NaN} />;
}

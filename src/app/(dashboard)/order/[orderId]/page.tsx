import type { Metadata } from "next";

import { OrderDetailsRoute } from "@/features/order-details/components/order-details-route";

export const metadata: Metadata = { title: "Order details" };

export const instant = false;

export default function Page() {
  return <OrderDetailsRoute />;
}

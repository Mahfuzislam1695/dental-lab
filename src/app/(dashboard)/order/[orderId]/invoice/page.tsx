import type { Metadata } from "next";

import { InvoiceRoute } from "@/features/order-details/components/print/invoice-route";

export const metadata: Metadata = { title: "Invoice" };

export const instant = false;

export default function Page() {
  return <InvoiceRoute />;
}

import type { Metadata } from "next";

import { WorkTicketRoute } from "@/features/order-details/components/print/work-ticket-route";

export const metadata: Metadata = { title: "Work ticket" };

export const instant = false;

export default function Page() {
  return <WorkTicketRoute />;
}

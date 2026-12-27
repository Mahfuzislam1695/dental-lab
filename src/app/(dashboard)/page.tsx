import type { Metadata } from "next";

import { OrdersDashboard } from "@/features/orders/components/orders-dashboard";

export const metadata: Metadata = { title: "Dashboard" };

export const instant = false;

export default function DashboardPage() {
  return <OrdersDashboard />;
}

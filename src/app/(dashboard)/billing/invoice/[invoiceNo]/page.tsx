import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { SubscriptionInvoiceRoute } from "@/features/billing/components/subscription-invoice";

export const metadata: Metadata = { title: "Subscription invoice" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="admin">
      <SubscriptionInvoiceRoute />
    </RoleGuard>
  );
}

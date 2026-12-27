import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { SubscriptionsPage } from "@/features/billing/components/subscriptions-page";

export const metadata: Metadata = { title: "Subscriptions" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="superAdmin">
      <SubscriptionsPage />
    </RoleGuard>
  );
}

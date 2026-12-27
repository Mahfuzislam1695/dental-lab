import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { BillingPage } from "@/features/billing/components/billing-page";

export const metadata: Metadata = { title: "Billing" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="labAdmin">
      <BillingPage />
    </RoleGuard>
  );
}

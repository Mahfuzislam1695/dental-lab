import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { PayoutStatusPage } from "@/features/payout/components/payout-status-page";

export const metadata: Metadata = { title: "Payout status" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="serviceLab">
      <PayoutStatusPage />
    </RoleGuard>
  );
}

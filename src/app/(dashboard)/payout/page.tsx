import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { PayoutPage } from "@/features/payout/components/payout-page";

export const metadata: Metadata = { title: "Payout" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="superAdmin">
      <PayoutPage />
    </RoleGuard>
  );
}

import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { PlansPage } from "@/features/billing/components/plans-page";

export const metadata: Metadata = { title: "Plans" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="superAdmin">
      <PlansPage />
    </RoleGuard>
  );
}

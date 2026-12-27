import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { OrderWizard } from "@/features/order-wizard/components/order-wizard";

export const metadata: Metadata = { title: "Add new order" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="client">
      <OrderWizard />
    </RoleGuard>
  );
}

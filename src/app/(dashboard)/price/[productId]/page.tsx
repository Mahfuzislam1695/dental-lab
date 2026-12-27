import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { ProductRoute } from "@/features/pricing/components/product-route";

export const metadata: Metadata = { title: "Edit service" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="superAdmin">
      <ProductRoute />
    </RoleGuard>
  );
}

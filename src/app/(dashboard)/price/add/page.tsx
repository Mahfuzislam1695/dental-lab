import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { AddProductPage } from "@/features/pricing/components/add-product-page";

export const metadata: Metadata = { title: "Add service" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="superAdmin">
      <AddProductPage />
    </RoleGuard>
  );
}

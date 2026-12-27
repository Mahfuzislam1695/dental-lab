import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { ProductsPage } from "@/features/pricing/components/products-page";

export const metadata: Metadata = { title: "Services & Prices" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="superAdmin">
      <ProductsPage />
    </RoleGuard>
  );
}

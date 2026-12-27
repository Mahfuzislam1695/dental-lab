import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { AddSpecificationPage } from "@/features/specifications/components/add-specification-page";

export const metadata: Metadata = { title: "Add lab specification" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="client">
      <AddSpecificationPage />
    </RoleGuard>
  );
}

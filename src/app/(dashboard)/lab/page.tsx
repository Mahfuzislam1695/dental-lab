import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { LabsPage } from "@/features/labs/components/labs-page";

export const metadata: Metadata = { title: "Labs" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="superAdmin">
      <LabsPage />
    </RoleGuard>
  );
}

import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { AddLabPage } from "@/features/labs/components/add-lab-page";

export const metadata: Metadata = { title: "Add lab" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="superAdmin">
      <AddLabPage />
    </RoleGuard>
  );
}

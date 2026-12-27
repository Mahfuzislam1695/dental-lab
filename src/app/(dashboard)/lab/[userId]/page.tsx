import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { LabRoute } from "@/features/labs/components/lab-route";

export const metadata: Metadata = { title: "Lab details" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="superAdmin">
      <LabRoute />
    </RoleGuard>
  );
}

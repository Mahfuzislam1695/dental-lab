import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { SpecificationsPage } from "@/features/specifications/components/specifications-page";

export const metadata: Metadata = { title: "Lab specifications" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="client">
      <SpecificationsPage />
    </RoleGuard>
  );
}

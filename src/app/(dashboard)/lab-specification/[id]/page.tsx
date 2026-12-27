import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { SpecificationRoute } from "@/features/specifications/components/specification-route";

export const metadata: Metadata = { title: "Lab specification" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="client">
      <SpecificationRoute />
    </RoleGuard>
  );
}

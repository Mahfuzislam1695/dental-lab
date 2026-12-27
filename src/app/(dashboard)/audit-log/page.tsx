import type { Metadata } from "next";

import { AuditLogPage } from "@/features/audit/components/audit-log-page";
import { RoleGuard } from "@/features/auth/role-guard";

export const metadata: Metadata = { title: "Audit log" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="superAdmin">
      <AuditLogPage />
    </RoleGuard>
  );
}

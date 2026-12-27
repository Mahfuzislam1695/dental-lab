import type { Metadata } from "next";

import { AnalyticsPage } from "@/features/analytics/components/analytics-page";
import { RoleGuard } from "@/features/auth/role-guard";

export const metadata: Metadata = { title: "Analytics" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="admin">
      <AnalyticsPage />
    </RoleGuard>
  );
}

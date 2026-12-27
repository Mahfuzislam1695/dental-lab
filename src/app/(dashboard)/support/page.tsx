import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { SupportInboxPage } from "@/features/contact/components/support-inbox-page";

export const metadata: Metadata = { title: "Support inbox" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="platform">
      <SupportInboxPage />
    </RoleGuard>
  );
}

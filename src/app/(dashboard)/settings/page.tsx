import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { SettingsPage } from "@/features/settings/components/settings-page";

export const metadata: Metadata = { title: "Settings" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="superAdmin">
      <SettingsPage />
    </RoleGuard>
  );
}

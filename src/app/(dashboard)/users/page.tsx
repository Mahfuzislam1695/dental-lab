import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { UsersPage } from "@/features/users/components/users-page";

export const metadata: Metadata = { title: "Users" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="admin">
      <UsersPage />
    </RoleGuard>
  );
}

import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { AddUserPage } from "@/features/users/components/add-user-page";

export const metadata: Metadata = { title: "Add user" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="admin">
      <AddUserPage />
    </RoleGuard>
  );
}

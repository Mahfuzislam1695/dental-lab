import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { UserRoute } from "@/features/users/components/user-route";

export const metadata: Metadata = { title: "User details" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="admin">
      <UserRoute />
    </RoleGuard>
  );
}

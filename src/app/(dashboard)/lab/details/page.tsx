import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { OwnLabForm } from "@/features/labs/components/own-lab-form";

export const metadata: Metadata = { title: "Lab details" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="admin">
      <OwnLabForm />
    </RoleGuard>
  );
}

import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { DentistRoute } from "@/features/dentists/components/dentist-route";

export const metadata: Metadata = { title: "Dentist details" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="client">
      <DentistRoute />
    </RoleGuard>
  );
}

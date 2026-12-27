import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { DentistsPage } from "@/features/dentists/components/dentists-page";

export const metadata: Metadata = { title: "Dentists" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="client">
      <DentistsPage />
    </RoleGuard>
  );
}

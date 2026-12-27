import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { PatientsPage } from "@/features/patients/components/patients-page";

export const metadata: Metadata = { title: "Patients" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="client">
      <PatientsPage />
    </RoleGuard>
  );
}

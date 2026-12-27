import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { AddPatientPage } from "@/features/patients/components/add-patient-page";

export const metadata: Metadata = { title: "Add patient" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="client">
      <AddPatientPage />
    </RoleGuard>
  );
}

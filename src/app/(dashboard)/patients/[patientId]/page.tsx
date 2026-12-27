import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { PatientRoute } from "@/features/patients/components/patient-route";

export const metadata: Metadata = { title: "Patient details" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="client">
      <PatientRoute />
    </RoleGuard>
  );
}

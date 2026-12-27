import type { Metadata } from "next";

import { RoleGuard } from "@/features/auth/role-guard";
import { AddDentistPage } from "@/features/dentists/components/add-dentist-page";

export const metadata: Metadata = { title: "Add dentist" };

export const instant = false;

export default function Page() {
  return (
    <RoleGuard allow="client">
      <AddDentistPage />
    </RoleGuard>
  );
}

import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";

import { AddPatientForm } from "./add-patient-form";

/** "Add new patient" screen. */
export function AddPatientPage() {
  return (
    <PageCard>
      <PageHeading title="Patients" />
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Patients", href: "/patients" },
          { label: "Add new patient" },
        ]}
      />
      <AddPatientForm />
    </PageCard>
  );
}

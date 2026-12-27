import { UserRoundPlus } from "lucide-react";

import { RecordCard, RecordHeader, RecordPage } from "@/components/shared/record-page";

import { AddPatientForm } from "./add-patient-form";

/** "Add new patient" screen. */
export function AddPatientPage() {
  return (
    <RecordPage
      crumbs={[
        { label: "Home", href: "/" },
        { label: "Patients", href: "/patients" },
        { label: "Add new patient" },
      ]}
    >
      <RecordHeader
        eyebrow="Patients"
        title="Add new patient"
        description="Only a name is needed. Orders you place for the patient are collected on their page."
        icon={UserRoundPlus}
      />
      <RecordCard>
        <AddPatientForm />
      </RecordCard>
    </RecordPage>
  );
}

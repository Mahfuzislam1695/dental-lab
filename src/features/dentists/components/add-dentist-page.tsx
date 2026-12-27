import { Stethoscope } from "lucide-react";

import { RecordCard, RecordHeader, RecordPage } from "@/components/shared/record-page";

import { AddDentistForm } from "./add-dentist-form";

/** "Add new dentist" screen. */
export function AddDentistPage() {
  return (
    <RecordPage
      crumbs={[
        { label: "Home", href: "/" },
        { label: "Dentists", href: "/dentists" },
        { label: "Add new dentist" },
      ]}
    >
      <RecordHeader
        eyebrow="Dentists"
        title="Add new dentist"
        description="A saved dentist can be picked on every new order instead of being typed in again."
        icon={Stethoscope}
      />
      <RecordCard>
        <AddDentistForm />
      </RecordCard>
    </RecordPage>
  );
}

import { Building2 } from "lucide-react";

import { RecordCard, RecordHeader, RecordPage } from "@/components/shared/record-page";

import { AddLabForm } from "./add-lab-form";

/** "Add new lab" screen. */
export function AddLabPage() {
  return (
    <RecordPage
      crumbs={[
        { label: "Home", href: "/" },
        { label: "Manage lab", href: "/lab" },
        { label: "Add new Lab" },
      ]}
    >
      <RecordHeader
        eyebrow="Labs"
        title="Add new lab"
        description="The lab gets an invitation and can add its own employees once it has signed in."
        icon={Building2}
      />
      <RecordCard>
        <AddLabForm />
      </RecordCard>
    </RecordPage>
  );
}

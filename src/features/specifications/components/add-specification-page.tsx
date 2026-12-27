import { FilePlus2 } from "lucide-react";

import { RecordCard, RecordHeader, RecordPage } from "@/components/shared/record-page";

import { AddSpecificationForm } from "./add-specification-form";

/** "Add new specification" screen. */
export function AddSpecificationPage() {
  return (
    <RecordPage
      crumbs={[
        { label: "Home", href: "/" },
        { label: "Manage Specification", href: "/lab-specification" },
        { label: "Add new specification" },
      ]}
    >
      <RecordHeader
        eyebrow="Lab specification"
        title="Add new specification"
        description="Standing instructions the service lab reads with every order of your lab."
        icon={FilePlus2}
      />
      <RecordCard>
        <AddSpecificationForm />
      </RecordCard>
    </RecordPage>
  );
}

import { PackagePlus } from "lucide-react";

import { RecordCard, RecordHeader, RecordPage } from "@/components/shared/record-page";

import { AddProductForm } from "./add-product-form";

/** "Add service" screen. */
export function AddProductPage() {
  return (
    <RecordPage
      crumbs={[
        { label: "Home", href: "/" },
        { label: "Services & Prices", href: "/price" },
        { label: "Add service" },
      ]}
    >
      <RecordHeader
        eyebrow="Services & Prices"
        title="Add service"
        description="An active service can be ordered by every client lab as soon as it is saved."
        icon={PackagePlus}
      />
      <RecordCard>
        <AddProductForm />
      </RecordCard>
    </RecordPage>
  );
}

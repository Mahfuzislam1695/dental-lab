import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";

import { AddSpecificationForm } from "./add-specification-form";

export function AddSpecificationPage() {
  return (
    <PageCard>
      <PageHeading title="Manage Lab Specification" />
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Manage Specification", href: "/lab-specification" },
          { label: "Add new specification" },
        ]}
      />
      <AddSpecificationForm />
    </PageCard>
  );
}

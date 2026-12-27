import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";

import { AddLabForm } from "./add-lab-form";

export function AddLabPage() {
  return (
    <PageCard>
      <PageHeading title="Manage Lab" />
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Manage lab", href: "/lab" },
          { label: "Add new Lab" },
        ]}
      />
      <AddLabForm />
    </PageCard>
  );
}

import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";

import { AddDentistForm } from "./add-dentist-form";

/** "Add new dentist" screen. */
export function AddDentistPage() {
  return (
    <PageCard>
      <PageHeading title="Dentists" />
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Dentists", href: "/dentists" },
          { label: "Add new dentist" },
        ]}
      />
      <AddDentistForm />
    </PageCard>
  );
}

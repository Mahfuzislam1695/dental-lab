import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";

import { AddProductForm } from "./add-product-form";

/** "Add service": a new entry of the service catalogue. */
export function AddProductPage() {
  return (
    <PageCard>
      <PageHeading title="Services & Prices" />
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Services & Prices", href: "/price" },
          { label: "Add service" },
        ]}
      />
      <AddProductForm />
    </PageCard>
  );
}

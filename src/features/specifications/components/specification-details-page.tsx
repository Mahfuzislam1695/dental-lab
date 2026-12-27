"use client";

import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { PageHeading } from "@/components/shared/page-heading";
import { ErrorState, LoadingState } from "@/components/shared/states";

import { useSpecificationQuery } from "../queries";
import { UpdateSpecificationForm } from "./update-specification-form";

/**
 * Edit screen for one specification. Unlike the other screens it has no white
 * card: the previous app renders it straight on the page background.
 */
export function SpecificationDetailsPage({ specificationId }: { specificationId: string }) {
  const { data: specification, isPending, isError } = useSpecificationQuery(specificationId);

  return (
    <section>
      <PageHeading title="Manage Lab Specification" />
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Manage Specification", href: "/lab-specification" },
          { label: "Details specification" },
        ]}
      />
      {isPending ? (
        <LoadingState label="Loading specification" />
      ) : isError ? (
        <ErrorState
          title="Specification not found"
          description="This specification does not exist any more."
        />
      ) : (
        <UpdateSpecificationForm key={specification._id} specification={specification} />
      )}
    </section>
  );
}

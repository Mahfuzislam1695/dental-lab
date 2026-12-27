"use client";

import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { isApiError } from "@/lib/api-error";

import { useDentistQuery } from "../queries";
import { UpdateDentistForm } from "./update-dentist-form";

/** Edit screen for one dentist. */
export function DentistDetailsPage({ dentistId }: { dentistId: string }) {
  const { data: dentist, isPending, isError, error } = useDentistQuery(dentistId);

  return (
    <PageCard>
      <PageHeading title="Dentists" />
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Dentists", href: "/dentists" },
          { label: "Dentist details" },
        ]}
      />
      {isPending ? (
        <LoadingState label="Loading dentist" />
      ) : isError ? (
        isApiError(error, "NOT_FOUND") ? (
          <ErrorState
            title="Dentist not found"
            description="This dentist does not exist any more."
          />
        ) : (
          <ErrorState />
        )
      ) : (
        <UpdateDentistForm key={dentist._id} dentist={dentist} />
      )}
    </PageCard>
  );
}

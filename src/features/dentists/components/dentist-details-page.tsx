"use client";

import { RecordCard, RecordHeader, RecordPage } from "@/components/shared/record-page";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { isApiError } from "@/lib/api-error";
import { formatDate } from "@/lib/format";

import { useDentistQuery } from "../queries";
import { UpdateDentistForm } from "./update-dentist-form";

/** Page of one dentist: key facts and the edit form. */
export function DentistDetailsPage({ dentistId }: { dentistId: string }) {
  const { data: dentist, isPending, isError, error } = useDentistQuery(dentistId);

  return (
    <RecordPage
      crumbs={[
        { label: "Home", href: "/" },
        { label: "Dentists", href: "/dentists" },
        { label: "Dentist details" },
      ]}
    >
      {isPending ? (
        <RecordCard>
          <LoadingState label="Loading dentist" />
        </RecordCard>
      ) : isError ? (
        <RecordCard>
          {isApiError(error, "NOT_FOUND") ? (
            <ErrorState
              title="Dentist not found"
              description="This dentist does not exist any more."
            />
          ) : (
            <ErrorState />
          )}
        </RecordCard>
      ) : (
        <>
          <RecordHeader
            eyebrow="Dentist"
            title={dentist.name}
            description={dentist.clinicName}
            facts={[
              { label: "Phone", value: dentist.contactNumber },
              { label: "Email", value: dentist.emailAddress },
              { label: "License", value: dentist.licenseNumber },
              { label: "Added", value: formatDate(dentist.createdAt) },
            ]}
          />
          <RecordCard>
            <UpdateDentistForm key={dentist._id} dentist={dentist} />
          </RecordCard>
        </>
      )}
    </RecordPage>
  );
}

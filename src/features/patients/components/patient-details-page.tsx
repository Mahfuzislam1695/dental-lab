"use client";

import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { isApiError } from "@/lib/api-error";

import { usePatientQuery } from "../queries";
import { PatientCaseHistory } from "./patient-case-history";
import { UpdatePatientForm } from "./update-patient-form";

/** Edit screen for one patient, with the orders placed for them. */
export function PatientDetailsPage({ patientId }: { patientId: string }) {
  const { data, isPending, isError, error } = usePatientQuery(patientId);

  return (
    <PageCard>
      <PageHeading title="Patients" />
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Patients", href: "/patients" },
          { label: "Patient details" },
        ]}
      />
      {isPending ? (
        <LoadingState label="Loading patient" />
      ) : isError ? (
        isApiError(error, "NOT_FOUND") ? (
          <ErrorState
            title="Patient not found"
            description="This patient does not exist any more."
          />
        ) : (
          <ErrorState />
        )
      ) : (
        <>
          <UpdatePatientForm key={data.patient._id} patient={data.patient} />
          <PatientCaseHistory orders={data.orders} />
        </>
      )}
    </PageCard>
  );
}

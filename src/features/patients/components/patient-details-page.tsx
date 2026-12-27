"use client";

import { differenceInYears } from "date-fns";

import { RecordCard, RecordHeader, RecordPage } from "@/components/shared/record-page";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { isOpenOrder } from "@/features/orders/attention";
import { isApiError } from "@/lib/api-error";
import { formatDate, formatDateKey } from "@/lib/format";

import { usePatientQuery } from "../queries";
import { PatientCaseHistory } from "./patient-case-history";
import { GENDER_LABELS } from "./patient-format";
import { UpdatePatientForm } from "./update-patient-form";

/** `12 Mar 1980 · 46 years`. */
function describeBirth(dateOfBirth: string): string {
  if (!dateOfBirth) return "";
  const age = differenceInYears(new Date(), new Date(`${dateOfBirth}T00:00`));
  return `${formatDateKey(dateOfBirth)} · ${age} ${age === 1 ? "year" : "years"}`;
}

/** Page of one patient: key facts, the edit form and the orders placed for them. */
export function PatientDetailsPage({ patientId }: { patientId: string }) {
  const { data, isPending, isError, error } = usePatientQuery(patientId);

  return (
    <RecordPage
      crumbs={[
        { label: "Home", href: "/" },
        { label: "Patients", href: "/patients" },
        { label: "Patient details" },
      ]}
    >
      {isPending ? (
        <RecordCard>
          <LoadingState label="Loading patient" />
        </RecordCard>
      ) : isError ? (
        <RecordCard>
          {isApiError(error, "NOT_FOUND") ? (
            <ErrorState
              title="Patient not found"
              description="This patient does not exist any more."
            />
          ) : (
            <ErrorState />
          )}
        </RecordCard>
      ) : (
        <>
          <RecordHeader
            eyebrow={`Patient #${data.patient.patientNo}`}
            title={`${data.patient.firstName} ${data.patient.lastName}`.trim()}
            facts={[
              { label: "Date of birth", value: describeBirth(data.patient.dateOfBirth) },
              {
                label: "Gender",
                value: data.patient.gender ? GENDER_LABELS[data.patient.gender] : "",
              },
              { label: "Orders", value: String(data.orders.length) },
              { label: "Open orders", value: String(data.orders.filter(isOpenOrder).length) },
              { label: "Added", value: formatDate(data.patient.createdAt) },
            ]}
          />
          <RecordCard>
            <UpdatePatientForm key={data.patient._id} patient={data.patient} />
          </RecordCard>
          <RecordCard wide={false}>
            <PatientCaseHistory orders={data.orders} />
          </RecordCard>
        </>
      )}
    </RecordPage>
  );
}

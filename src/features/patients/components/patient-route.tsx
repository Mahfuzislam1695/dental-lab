"use client";

import { useParams } from "next/navigation";

import { PatientDetailsPage } from "./patient-details-page";

/** Reads the patient id from the URL. Rendered below the auth gate, so never prerendered. */
export function PatientRoute() {
  const { patientId } = useParams<{ patientId: string }>();
  return <PatientDetailsPage patientId={patientId} />;
}

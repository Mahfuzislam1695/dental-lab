"use client";

import { useParams } from "next/navigation";

import { DentistDetailsPage } from "./dentist-details-page";

/** Reads the dentist id from the URL. Rendered below the auth gate, so never prerendered. */
export function DentistRoute() {
  const { dentistId } = useParams<{ dentistId: string }>();
  return <DentistDetailsPage dentistId={dentistId} />;
}

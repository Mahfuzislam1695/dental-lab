"use client";

import { useParams } from "next/navigation";

import { LabDetailsPage } from "./lab-details-page";

/** Reads the lab id from the URL. Rendered below the auth gate, so never prerendered. */
export function LabRoute() {
  const { userId } = useParams<{ userId: string }>();
  return <LabDetailsPage labId={userId} />;
}

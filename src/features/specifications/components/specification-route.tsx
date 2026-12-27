"use client";

import { useParams } from "next/navigation";

import { SpecificationDetailsPage } from "./specification-details-page";

/** Reads the specification id from the URL. Rendered below the auth gate, so never prerendered. */
export function SpecificationRoute() {
  const { id } = useParams<{ id: string }>();
  return <SpecificationDetailsPage specificationId={id} />;
}

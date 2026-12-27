"use client";

import { useParams } from "next/navigation";

import { UserDetailsPage } from "./user-details-page";

/** Reads the user id from the URL. Rendered below the auth gate, so never prerendered. */
export function UserRoute() {
  const { userId } = useParams<{ userId: string }>();
  return <UserDetailsPage userId={userId} />;
}

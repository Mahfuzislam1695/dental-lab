"use client";

import { useSearchParams } from "next/navigation";

import { useInvitationQuery } from "../queries";
import { AcceptInvitationForm } from "./accept-invitation-form";
import { TokenFallback } from "./token-fallback";

const INVALID_LINK =
  "This invitation is invalid, was already used or has expired. Ask your admin to send it again.";

function InvitationLoader({ token }: { token: string }) {
  const { data: invitation, isPending, isError } = useInvitationQuery(token);

  if (isPending) return <TokenFallback />;
  if (isError) {
    return (
      <p role="alert" className="mt-8 text-center text-sm text-ink">
        {INVALID_LINK}
      </p>
    );
  }

  return <AcceptInvitationForm token={token} invitation={invitation} />;
}

/**
 * Reads the token of the invitation link from the URL. Must be wrapped in
 * `<Suspense>`: the query string is unknown while the page is prerendered.
 */
export function AcceptInvitationPanel() {
  const token = useSearchParams().get("token");

  if (!token) {
    return (
      <p role="alert" className="mt-8 text-center text-sm text-ink">
        This page needs the link of an invitation email.
      </p>
    );
  }

  return <InvitationLoader token={token} />;
}

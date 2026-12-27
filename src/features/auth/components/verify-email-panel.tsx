"use client";

import { useSearchParams } from "next/navigation";

import { GradientButton } from "@/components/shared/gradient-button";
import { getSessionUserId } from "@/lib/session";

import { useVerifyEmailMutation } from "../queries";
import { AuthLink } from "./auth-link";

/**
 * Confirms the email address a verification link was sent to. The link is
 * confirmed by a button, so mail scanners that open links do not use it up.
 * Must be wrapped in `<Suspense>`: the query string is unknown while the page
 * is prerendered.
 */
export function VerifyEmailPanel() {
  const token = useSearchParams().get("token");
  const verifyEmail = useVerifyEmailMutation();

  if (!token) {
    return (
      <p role="alert" className="mt-8 text-center text-sm text-ink">
        This page needs the link of a confirmation email. Sign in to have a new one sent.
      </p>
    );
  }

  if (verifyEmail.isSuccess) {
    const signedIn = getSessionUserId() !== null;
    return (
      <div className="mt-8 text-center text-sm text-ink">
        <p role="status">Your email address is confirmed. Thank you.</p>
        <p className="mt-4">
          <AuthLink href={signedIn ? "/" : "/login"}>
            {signedIn ? "Continue to the app" : "Sign in"}
          </AuthLink>
        </p>
      </div>
    );
  }

  return (
    <div className="mt-8 text-center">
      {verifyEmail.isError && (
        <p role="alert" className="mb-6 text-sm text-destructive">
          This link is invalid, was already used or has expired. Sign in to have a new one sent.
        </p>
      )}
      <GradientButton
        type="button"
        loading={verifyEmail.isPending}
        onClick={() => verifyEmail.mutate({ token })}
      >
        Confirm my email address
      </GradientButton>
    </div>
  );
}

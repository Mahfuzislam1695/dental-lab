"use client";

import { useSearchParams } from "next/navigation";

import { AuthLink } from "./auth-link";
import { ResetPasswordForm } from "./reset-password-form";

/**
 * Reads the token of the reset link from the URL. Must be wrapped in
 * `<Suspense>`: the query string is unknown while the page is prerendered.
 */
export function ResetPasswordPanel() {
  const token = useSearchParams().get("token");

  if (!token) {
    return (
      <p role="alert" className="mt-8 text-center text-sm text-ink">
        This page needs a reset link. <AuthLink href="/forgot-password">Request a new one</AuthLink>
      </p>
    );
  }

  return <ResetPasswordForm token={token} />;
}

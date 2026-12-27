import { Suspense } from "react";

import { AuthLink } from "./auth-link";
import { AuthShell } from "./auth-shell";
import { TokenFallback } from "./token-fallback";
import { VerifyEmailPanel } from "./verify-email-panel";

export function VerifyEmailScreen() {
  return (
    <AuthShell subtitle="Confirm your email address">
      <Suspense fallback={<TokenFallback />}>
        <VerifyEmailPanel />
      </Suspense>
      <p className="mt-6 text-center text-sm text-gray-500">
        <AuthLink href="/login">Back to sign in</AuthLink>
      </p>
    </AuthShell>
  );
}

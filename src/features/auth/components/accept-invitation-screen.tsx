import { Suspense } from "react";

import { AcceptInvitationPanel } from "./accept-invitation-panel";
import { AuthLink } from "./auth-link";
import { AuthShell } from "./auth-shell";
import { TokenFallback } from "./token-fallback";

export function AcceptInvitationScreen() {
  return (
    <AuthShell subtitle="Accept your invitation">
      <Suspense fallback={<TokenFallback />}>
        <AcceptInvitationPanel />
      </Suspense>
      <p className="mt-6 text-center text-sm text-gray-500">
        Already have a password? <AuthLink href="/login">Sign in</AuthLink>
      </p>
    </AuthShell>
  );
}

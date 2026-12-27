import { Suspense } from "react";

import { Spinner } from "@/components/ui/spinner";

import { AuthLink } from "./auth-link";
import { AuthShell } from "./auth-shell";
import { ResetPasswordPanel } from "./reset-password-panel";

export function ResetPasswordScreen() {
  return (
    <AuthShell subtitle="Choose a new password">
      <Suspense
        fallback={
          <div className="mt-8 flex justify-center">
            <Spinner className="size-6 text-brand-solid-fg" />
          </div>
        }
      >
        <ResetPasswordPanel />
      </Suspense>
      <p className="mt-6 text-center text-sm text-gray-500">
        <AuthLink href="/login">Back to sign in</AuthLink>
      </p>
    </AuthShell>
  );
}

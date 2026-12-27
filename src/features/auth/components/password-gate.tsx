"use client";

import { Button } from "@/components/ui/button";

import { useCurrentUser } from "../session-context";
import { useLogout } from "../use-logout";

interface PasswordGateProps {
  /** The change-password form shown while the account still has a temporary password. */
  form: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Accounts created by somebody else start with a temporary password. Until its
 * owner replaces it, this shows the change-password form in place of the whole
 * signed-in area.
 */
export function PasswordGate({ form, children }: PasswordGateProps) {
  const user = useCurrentUser();
  const logout = useLogout();

  if (!user.mustChangePassword) return children;

  return (
    <main className="min-h-screen bg-app px-4 py-6">
      <p
        role="status"
        className="mb-6 ml-4 max-w-xl rounded-lg border border-rule bg-surface px-4 py-3 text-sm text-ink"
      >
        Your account uses a temporary password. Choose your own password to continue.
      </p>
      {form}
      <Button
        type="button"
        variant="outline"
        onClick={logout}
        className="mt-6 ml-6 border-destructive/50 text-destructive uppercase hover:border-destructive hover:bg-destructive/5 hover:text-destructive"
      >
        Logout
      </Button>
    </main>
  );
}

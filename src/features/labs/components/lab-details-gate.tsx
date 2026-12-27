"use client";

import { useCurrentUser } from "@/features/auth/session-context";
import { needsLabDetails } from "@/lib/roles";

import { OwnLabForm } from "./own-lab-form";

/**
 * Lab admins must record their lab's address before using the app. Until they
 * do, this shows the lab details form in place of the whole signed-in area.
 */
export function LabDetailsGate({ children }: { children: React.ReactNode }) {
  const user = useCurrentUser();

  if (needsLabDetails(user)) {
    return (
      <main className="min-h-screen bg-app px-4 pb-4">
        <OwnLabForm showLogout />
      </main>
    );
  }

  return children;
}

"use client";

import { use, useEffect } from "react";
import { useRouter } from "next/navigation";
import { browser } from "react-dom";

import { ToothLoader } from "@/components/shared/tooth-loader";

import { useProfileQuery } from "./queries";
import { SessionProvider } from "./session-context";

/**
 * Renders its children only for a signed-in user and provides that user
 * through `useCurrentUser()`. Everyone else is sent to the login page.
 *
 * Must be wrapped in `<Suspense>`: the session lives in browser storage, so
 * this subtree is skipped during prerendering.
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  use(browser("The session is stored in localStorage."));

  const router = useRouter();
  const { data: user, isError } = useProfileQuery();

  useEffect(() => {
    if (isError) router.replace("/login");
  }, [isError, router]);

  if (!user) return <ToothLoader fullScreen />;

  return <SessionProvider user={user}>{children}</SessionProvider>;
}

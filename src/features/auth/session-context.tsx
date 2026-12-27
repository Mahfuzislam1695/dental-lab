"use client";

import { createContext, useContext } from "react";

import type { PublicUser } from "@/types/user";

const SessionContext = createContext<PublicUser | null>(null);

export function SessionProvider({
  user,
  children,
}: {
  user: PublicUser;
  children: React.ReactNode;
}) {
  return <SessionContext.Provider value={user}>{children}</SessionContext.Provider>;
}

/** The signed-in user. Available everywhere below `<AuthGate>`. */
export function useCurrentUser(): PublicUser {
  const user = useContext(SessionContext);
  if (!user) throw new Error("useCurrentUser must be used below <AuthGate>");
  return user;
}

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { ToothLoader } from "@/components/shared/tooth-loader";
import { hasAccess, type AccessGroup } from "@/lib/roles";

import { useCurrentUser } from "./session-context";

/** Shows its children only to roles in `allow`; others go back to the dashboard. */
export function RoleGuard({ allow, children }: { allow: AccessGroup; children: React.ReactNode }) {
  const router = useRouter();
  const { userRole } = useCurrentUser();
  const allowed = hasAccess(userRole, allow);

  useEffect(() => {
    if (!allowed) router.replace("/");
  }, [allowed, router]);

  if (!allowed) return <ToothLoader />;

  return children;
}

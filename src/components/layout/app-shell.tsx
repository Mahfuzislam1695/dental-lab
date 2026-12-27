"use client";

import { useState } from "react";

import { ThemeMenu } from "@/components/shared/theme-menu";
import { EmailVerificationBanner } from "@/features/auth/components/email-verification-banner";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import { cn } from "@/lib/utils";

import { Sidebar } from "./sidebar";
import { useIsCompact } from "./use-is-compact";

/**
 * Page frame for the signed-in area: fixed sidebar, a slim top bar and the
 * routed content. Sidebar and top bar are left out when a page is printed.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const isCompact = useIsCompact();
  const [expanded, setExpanded] = useState(true);
  const collapsed = isCompact || !expanded;

  return (
    <div className="flex min-h-screen bg-app print:block print:min-h-0 print:bg-transparent">
      <Sidebar
        collapsed={collapsed}
        onToggle={isCompact ? undefined : () => setExpanded((value) => !value)}
      />
      <div
        className={cn(
          "flex min-h-[calc(100vh-0.1rem)] w-full min-w-0 flex-col px-4 pt-2 pb-4 transition-[padding] print:block print:min-h-0 print:p-0 print:pl-0",
          collapsed ? "pl-24" : "pl-60"
        )}
      >
        <header className="flex h-9 shrink-0 items-center justify-end gap-2 print:hidden">
          <ThemeMenu />
          <NotificationBell />
        </header>
        <EmailVerificationBanner />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}

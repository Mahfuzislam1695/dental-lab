"use client";

import Link from "next/link";
import { Menu, Plus } from "lucide-react";

import { useState } from "react";

import { ThemeMenu } from "@/components/shared/theme-menu";
import { EmailVerificationBanner } from "@/features/auth/components/email-verification-banner";
import { useCurrentUser } from "@/features/auth/session-context";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import { canPlaceOrders, ROLE_LABELS } from "@/lib/roles";
import { cn } from "@/lib/utils";

import { OrderJump } from "./order-jump";
import { Sidebar } from "./sidebar";
import { useIsCompact, useIsPhone } from "./use-is-compact";

/**
 * Page frame for the signed-in area: fixed sidebar, a top bar that stays in
 * view and names the role, and the routed content. Sidebar and top bar are left out when a page is printed.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const user = useCurrentUser();
  const isCompact = useIsCompact();
  const [expanded, setExpanded] = useState(true);
  const isPhone = useIsPhone();
  const [menuOpen, setMenuOpen] = useState(false);
  const collapsed = !isPhone && (isCompact || !expanded);
  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="min-h-screen bg-app print:min-h-0 print:bg-transparent">
      <Sidebar
        collapsed={collapsed}
        onToggle={
          isPhone ? closeMenu : isCompact ? undefined : () => setExpanded((value) => !value)
        }
        drawer={isPhone ? { open: menuOpen, onClose: closeMenu } : undefined}
      />
      {isPhone && menuOpen && (
        <div aria-hidden onClick={closeMenu} className="fixed inset-0 z-30 bg-black/50" />
      )}
      <div
        className={cn(
          "flex min-h-screen min-w-0 flex-col transition-[padding] print:block print:min-h-0 print:pl-0",
          isPhone ? "pl-0" : collapsed ? "pl-18" : "pl-60"
        )}
      >
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-rule bg-app/85 px-6 backdrop-blur-md max-sm:px-4 print:hidden">
          {isPhone && (
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-rule bg-surface text-ink"
            >
              <Menu aria-hidden className="size-5" />
            </button>
          )}
          <p className="mr-auto flex min-w-0 items-center gap-2 font-mono text-xs tracking-wider text-label uppercase">
            <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-wax" />
            <span className="truncate">{ROLE_LABELS[user.userRole]}</span>
          </p>
          <div className="flex items-center gap-2">
            <OrderJump />
            {canPlaceOrders(user.userRole) && (
              <Link
                href="/orders/add"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-solid pr-3.5 pl-2.5 text-sm font-semibold text-white shadow-paper transition-colors hover:bg-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-solid-fg max-sm:w-9 max-sm:justify-center max-sm:px-0"
              >
                <Plus aria-hidden className="size-4" />
                <span className="max-sm:sr-only">New order</span>
              </Link>
            )}
            <ThemeMenu />
            <NotificationBell />
          </div>
        </header>
        <div className="flex min-w-0 flex-1 flex-col px-6 pt-2 pb-8 max-sm:px-4 print:block print:p-0">
          <EmailVerificationBanner />
          <main className="min-w-0 flex-1">{children}</main>
        </div>
      </div>
    </div>
  );
}

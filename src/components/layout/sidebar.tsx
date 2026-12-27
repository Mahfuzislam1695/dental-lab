"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, PanelLeftClose, User } from "lucide-react";

import { useCurrentUser } from "@/features/auth/session-context";
import { useLogout } from "@/features/auth/use-logout";
import { cn } from "@/lib/utils";

import { getNavItems, isNavItemActive } from "./nav-items";

interface SidebarProps {
  /** Icon-only rail. */
  collapsed: boolean;
  /** Omitted on small screens, where the rail cannot be expanded. */
  onToggle?: () => void;
  /** On a phone the sidebar is a drawer over the page; this says whether it is open. */
  drawer?: { open: boolean; onClose: () => void };
}

const itemClass =
  "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-nav-muted transition-colors hover:bg-white/8 hover:text-white focus-visible:text-white focus-visible:outline-2 focus-visible:outline-white";

/** The current page: a lighter row with a bar in the accent colour on its left edge. */
const activeClass =
  "bg-white/10 text-white before:absolute before:inset-y-1.5 before:-left-3 before:w-1 before:rounded-r-full before:bg-wax";

function LogoTile() {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
      <Image src="/assets/tooth.png" alt="" width={40} height={40} className="h-7 w-auto" />
    </span>
  );
}

export function Sidebar({ collapsed, onToggle, drawer }: SidebarProps) {
  const pathname = usePathname();
  const user = useCurrentUser();
  const logout = useLogout();
  const items = getNavItems(user.userRole);
  const onProfile = isNavItemActive("/me", pathname);

  return (
    <aside
      inert={drawer && !drawer.open}
      onKeyDown={drawer ? (event) => event.key === "Escape" && drawer.onClose() : undefined}
      onClick={
        drawer
          ? (event) => {
              // Following a link closes the drawer; the page behind it changes.
              if ((event.target as HTMLElement).closest("a")) drawer.onClose();
            }
          : undefined
      }
      className={cn(
        "fixed inset-y-0 left-0 z-40 bg-sidebar print:hidden",
        drawer
          ? cn(
              "w-64 max-w-[85vw] shadow-paper-raised transition-transform",
              !drawer.open && "-translate-x-full"
            )
          : cn("transition-[width]", collapsed ? "w-18" : "w-60")
      )}
    >
      <nav aria-label="Main" className="grid h-full grid-cols-1 grid-rows-[auto_1fr_auto]">
        {collapsed ? (
          <button
            type="button"
            onClick={onToggle}
            disabled={!onToggle}
            aria-label="Expand sidebar"
            className="flex h-16 items-center justify-center disabled:cursor-default"
          >
            <LogoTile />
          </button>
        ) : (
          <div className="flex h-16 items-center justify-between gap-2 px-4">
            <div className="flex min-w-0 items-center gap-3">
              <LogoTile />
              <div className="flex min-w-0 flex-col text-white">
                <span className="font-heading text-lg leading-5 font-semibold">DentalLab</span>
                <span className="truncate font-mono text-[11px] tracking-wider text-nav-muted uppercase">
                  {user.country || "Canada"}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggle}
              aria-label={drawer ? "Close menu" : "Collapse sidebar"}
              className="flex size-8 shrink-0 items-center justify-center rounded-lg text-nav-muted transition-colors hover:bg-white/8 hover:text-white"
            >
              <PanelLeftClose className="size-5" />
            </button>
          </div>
        )}

        <ul className="flex flex-col gap-1 overflow-y-auto px-3 py-3">
          {items.map(({ href, label, icon: Icon }) => {
            const active = isNavItemActive(href, pathname);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  aria-label={collapsed ? label : undefined}
                  title={collapsed ? label : undefined}
                  className={cn(itemClass, active && activeClass, collapsed && "justify-center")}
                >
                  <Icon className="size-5 shrink-0" />
                  {!collapsed && <span>{label}</span>}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="flex flex-col gap-1 border-t border-white/10 px-3 py-3">
          <Link
            href="/me"
            aria-current={onProfile ? "page" : undefined}
            aria-label={collapsed ? "My profile" : undefined}
            title={collapsed ? "My profile" : undefined}
            className={cn(itemClass, onProfile && activeClass, collapsed && "justify-center")}
          >
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-user-chip text-white">
              <User className="size-4" />
            </span>
            {!collapsed && <span className="min-w-0 truncate">Hi {user.firstName}!</span>}
          </Link>
          <button
            type="button"
            onClick={logout}
            aria-label={collapsed ? "Logout" : undefined}
            title={collapsed ? "Logout" : undefined}
            className={cn(itemClass, "w-full", collapsed && "justify-center")}
          >
            <LogOut className="size-5 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </nav>
    </aside>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Menu, User } from "lucide-react";

import { useCurrentUser } from "@/features/auth/session-context";
import { useLogout } from "@/features/auth/use-logout";
import { cn } from "@/lib/utils";

import { getNavItems, isNavItemActive } from "./nav-items";

interface SidebarProps {
  /** Icon-only rail. */
  collapsed: boolean;
  /** Omitted on small screens, where the rail cannot be expanded. */
  onToggle?: () => void;
}

const itemClass =
  "flex items-center gap-3 rounded-md px-4 py-2 text-nav-muted transition-colors hover:text-white focus-visible:text-white focus-visible:outline-2 focus-visible:outline-white";

function LogoTile() {
  return (
    <span className="flex items-center justify-center rounded-lg border border-dotted border-tile-border bg-tile">
      <Image src="/assets/tooth.png" alt="" width={40} height={40} className="h-10 w-auto" />
    </span>
  );
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const pathname = usePathname();
  const user = useCurrentUser();
  const logout = useLogout();
  const items = getNavItems(user.userRole);

  return (
    <aside
      className={cn(
        "fixed top-0 left-0 z-30 h-[97%] p-4 transition-[width] print:hidden",
        collapsed ? "w-24" : "w-60"
      )}
    >
      <nav
        aria-label="Main"
        className="grid h-full grid-cols-1 grid-rows-[auto_1fr_auto] gap-4 rounded-lg bg-sidebar"
      >
        {collapsed ? (
          <button
            type="button"
            onClick={onToggle}
            disabled={!onToggle}
            aria-label="Expand sidebar"
            className="mt-4 flex justify-center disabled:cursor-default"
          >
            <LogoTile />
          </button>
        ) : (
          <div className="flex justify-between p-4">
            <div className="flex items-center gap-2">
              <LogoTile />
              <div className="flex flex-col justify-center text-white">
                <span className="text-base font-bold">DentalLab</span>
                <span className="text-[13px] font-light">{user.country || "CANADA"}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggle}
              aria-label="Collapse sidebar"
              className="flex items-center justify-center text-white"
            >
              <Menu className="size-6" />
            </button>
          </div>
        )}

        {/* The platform admin has many entries; they move closer so "Logout" stays in view. */}
        <ul className={cn("flex flex-col overflow-y-auto", items.length > 10 ? "gap-1" : "gap-4")}>
          {items.map(({ href, label, icon: Icon }) => {
            const active = isNavItemActive(href, pathname);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  aria-label={collapsed ? label : undefined}
                  title={collapsed ? label : undefined}
                  className={cn(itemClass, active && "text-white", collapsed && "justify-center")}
                >
                  <Icon className="size-6 shrink-0" />
                  {!collapsed && <span>{label}</span>}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={logout}
              aria-label={collapsed ? "Logout" : undefined}
              title={collapsed ? "Logout" : undefined}
              className={cn(itemClass, "w-full", collapsed && "justify-center")}
            >
              <LogOut className="size-6 shrink-0" />
              {!collapsed && <span>Logout</span>}
            </button>
          </li>
        </ul>

        <Link
          href="/me"
          aria-current={isNavItemActive("/me", pathname) ? "page" : undefined}
          aria-label={collapsed ? "My profile" : undefined}
          className={cn(
            itemClass,
            "mb-2",
            isNavItemActive("/me", pathname) && "text-white",
            collapsed && "justify-center"
          )}
        >
          <span className="flex w-fit shrink-0 rounded-lg bg-user-chip p-0.5 text-white">
            <User className="size-6" />
          </span>
          {!collapsed && <span className="min-w-0 truncate">Hi {user.firstName}!</span>}
        </Link>
      </nav>
    </aside>
  );
}

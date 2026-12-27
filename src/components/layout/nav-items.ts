import {
  BriefcaseMedical,
  ChartColumn,
  CircleDollarSign,
  Contact,
  CreditCard,
  House,
  Inbox,
  Layers,
  Ratio,
  Receipt,
  ScrollText,
  Settings,
  Stethoscope,
  Users,
  WalletCards,
  type LucideIcon,
} from "lucide-react";

import type { UserRole } from "@/types/user";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Roles that see the entry; omitted means everyone. */
  roles?: readonly UserRole[];
}

const PLACES_ORDERS = ["admin", "employee", "clientAdmin", "clientEmployee"] as const;
const ANY_ADMIN = ["admin", "clientAdmin", "serviceAdmin"] as const;

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard", icon: House },
  { href: "/lab", label: "Manage Lab", icon: BriefcaseMedical, roles: ["admin"] },
  { href: "/users", label: "Manage Employee", icon: Users, roles: ANY_ADMIN },
  { href: "/patients", label: "Patients", icon: Contact, roles: PLACES_ORDERS },
  { href: "/dentists", label: "Dentists", icon: Stethoscope, roles: PLACES_ORDERS },
  { href: "/price", label: "Services & Prices", icon: CircleDollarSign, roles: ["admin"] },
  {
    href: "/lab-specification",
    label: "Lab Specification",
    icon: Ratio,
    roles: ["clientAdmin", "clientEmployee"],
  },
  { href: "/analytics", label: "Analytics", icon: ChartColumn, roles: ANY_ADMIN },
  { href: "/payout", label: "Payout", icon: CreditCard, roles: ["admin"] },
  { href: "/payout-status", label: "Payout Status", icon: CreditCard, roles: ["serviceAdmin"] },
  { href: "/billing", label: "Billing", icon: Receipt, roles: ["clientAdmin", "serviceAdmin"] },
  { href: "/subscriptions", label: "Subscriptions", icon: WalletCards, roles: ["admin"] },
  { href: "/plans", label: "Plans", icon: Layers, roles: ["admin"] },
  { href: "/support", label: "Support Inbox", icon: Inbox, roles: ["admin", "employee"] },
  { href: "/settings", label: "Settings", icon: Settings, roles: ["admin"] },
  { href: "/audit-log", label: "Audit Log", icon: ScrollText, roles: ["admin"] },
];

export function getNavItems(role: UserRole): NavItem[] {
  return NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(role));
}

/** The dashboard is active on `/` only; other entries also on their sub-pages. */
export function isNavItemActive(href: string, pathname: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

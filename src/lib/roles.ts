import type { PublicUser, UserRole } from "@/types/user";

/** Roles that work for the platform operator and see every lab's orders. */
const PLATFORM_ROLES: readonly UserRole[] = ["admin", "employee"];
const CLIENT_ROLES: readonly UserRole[] = ["clientAdmin", "clientEmployee"];
const SERVICE_ROLES: readonly UserRole[] = ["serviceAdmin", "serviceEmployee"];

export const isPlatformRole = (role: UserRole): boolean => PLATFORM_ROLES.includes(role);
export const isClientRole = (role: UserRole): boolean => CLIENT_ROLES.includes(role);
export const isServiceRole = (role: UserRole): boolean => SERVICE_ROLES.includes(role);

/** Access groups used by route guards. Names follow the previous app's guards. */
export const ACCESS_GROUPS = {
  /** Any admin: platform admin or the admin of a lab. */
  admin: ["admin", "serviceAdmin", "clientAdmin"],
  /** Everyone who may place orders: platform staff and client labs. */
  client: ["admin", "employee", "clientAdmin", "clientEmployee"],
  /** Platform staff: the platform admin and its employees. */
  platform: ["admin", "employee"],
  /** Platform admin only. */
  superAdmin: ["admin"],
  /** The account of a service lab, which is paid for completed work. */
  serviceLab: ["serviceAdmin"],
  /** The account of a lab itself, which owns its subscription. */
  labAdmin: ["clientAdmin", "serviceAdmin"],
} as const satisfies Record<string, readonly UserRole[]>;

export type AccessGroup = keyof typeof ACCESS_GROUPS;

export function hasAccess(role: UserRole, group: AccessGroup): boolean {
  return (ACCESS_GROUPS[group] as readonly UserRole[]).includes(role);
}

/** Orders may be created and edited by everyone except service labs. */
export const canPlaceOrders = (role: UserRole): boolean => hasAccess(role, "client");

/** Service labs work from the order number only; patient and doctor stay hidden. */
export const canSeePatient = (role: UserRole): boolean => !isServiceRole(role);

/**
 * The lab an account acts for: employees act for the admin that created them,
 * admins act for themselves.
 */
export function getLabId(user: Pick<PublicUser, "_id" | "createId">): string {
  return user.createId ?? user._id;
}

/** Lab admins must complete their address before they can use the app. */
export function needsLabDetails(user: PublicUser): boolean {
  const isLabAdmin = user.userRole === "serviceAdmin" || user.userRole === "clientAdmin";
  return isLabAdmin && (!user.country || !user.city);
}

/** The employee role each kind of admin is allowed to create. */
const EMPLOYEE_ROLE_BY_ADMIN: Partial<Record<UserRole, UserRole>> = {
  admin: "employee",
  clientAdmin: "clientEmployee",
  serviceAdmin: "serviceEmployee",
};

export function getCreatableEmployeeRole(adminRole: UserRole): UserRole | undefined {
  return EMPLOYEE_ROLE_BY_ADMIN[adminRole];
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Super Admin",
  employee: "Super Employee",
  clientAdmin: "Client Lab",
  clientEmployee: "Client Lab Employee",
  serviceAdmin: "Service Lab",
  serviceEmployee: "Service Lab Employee",
};

/** Name shown next to a chat message, by the sender's side. */
export function getSenderLabel(role: UserRole): string {
  if (isClientRole(role)) return "Client Lab";
  if (isServiceRole(role)) return "Service Lab";
  return "Admin panel";
}

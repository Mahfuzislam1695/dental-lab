import type { NotificationType } from "./notification";

export const USER_ROLES = [
  "admin",
  "employee",
  "clientAdmin",
  "clientEmployee",
  "serviceAdmin",
  "serviceEmployee",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const ACCOUNT_STATUSES = ["ACTIVE", "INACTIVE"] as const;

export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

/** How tooth numbers are written on screen. Orders always store FDI numbers. */
export const TOOTH_NUMBERING_SYSTEMS = ["fdi", "universal", "palmer"] as const;

export type ToothNumbering = (typeof TOOTH_NUMBERING_SYSTEMS)[number];

/** Which kinds of order notification a user wants; each is on unless switched off. */
export type NotificationPreferences = Record<NotificationType, boolean>;

export interface UserPreferences {
  toothNumbering: ToothNumbering;
  notifications: NotificationPreferences;
}

/**
 * Users and labs live in one collection. A lab is the account of a
 * `clientAdmin` or `serviceAdmin`; employees point at their admin via `createId`.
 */
export interface User {
  _id: string;
  /** Human readable sequential id shown in tables. */
  userId: number;
  /** Full name for people, lab name for lab accounts. */
  firstName: string;
  emailAddress: string;
  contactNumber: string;
  userRole: UserRole;
  status: AccountStatus;
  password: string;
  /** True while the account still uses a password somebody else chose for it. */
  mustChangePassword: boolean;
  /** Wrong passwords entered in a row; reset by a successful sign-in. */
  failedLogins: number;
  /** Sign-in is refused until this moment after too many wrong passwords. */
  lockedUntil: string | null;
  /** True once the owner has confirmed the email address with the link sent to it. */
  emailVerified: boolean;
  /** When the terms of service and privacy policy were accepted; `null` for accounts never asked. */
  termsAcceptedAt: string | null;
  /** True while an invited account has not chosen its password yet; it cannot sign in. */
  invitationPending: boolean;
  /** True when sign-in also asks for a code from an authenticator app. */
  mfaEnabled: boolean;
  /** Shared secret of the authenticator app, base32. Never leaves the data layer. */
  mfaSecret: string | null;
  /** Secret offered during set-up, kept until the first code proves the app has it. */
  mfaPendingSecret: string | null;
  preferences: UserPreferences;
  /** `_id` of the admin account that created this employee. */
  createId?: string;
  country?: string;
  stateName?: string;
  city?: string;
  zipCode?: string;
  /** True for lab accounts. */
  lab?: boolean;
  labCapacity?: number;
  availableCapacity?: number;
  createdAt: string;
}

/** A user record without its credentials and sign-in bookkeeping, safe to hand to the UI. */
export type PublicUser = Omit<
  User,
  "password" | "failedLogins" | "lockedUntil" | "mfaSecret" | "mfaPendingSecret"
>;

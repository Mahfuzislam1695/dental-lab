import type { NotificationPreferences, User } from "@/types/user";

type AccountDefaults = Pick<
  User,
  | "status"
  | "mustChangePassword"
  | "failedLogins"
  | "lockedUntil"
  | "emailVerified"
  | "termsAcceptedAt"
  | "invitationPending"
  | "mfaEnabled"
  | "mfaSecret"
  | "mfaPendingSecret"
  | "preferences"
>;

/** Every kind of notification is on until its owner switches it off. */
export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  order_created: true,
  status_changed: true,
  message: true,
  order_cancelled: true,
};

/**
 * Fields every new account starts with. An account created for somebody else
 * (`invited`) has no password and cannot sign in until its owner accepts the
 * invitation; a lab that registers itself still has to confirm its address.
 */
export function newAccountDefaults(invited: boolean): AccountDefaults {
  return {
    status: "ACTIVE",
    mustChangePassword: false,
    failedLogins: 0,
    lockedUntil: null,
    emailVerified: false,
    termsAcceptedAt: null,
    invitationPending: invited,
    mfaEnabled: false,
    mfaSecret: null,
    mfaPendingSecret: null,
    preferences: { toothNumbering: "fdi", notifications: { ...DEFAULT_NOTIFICATION_PREFERENCES } },
  };
}

/**
 * What an email of this demo build would contain. There is no mail server, so
 * the app shows the link on screen where the real one sends it.
 */
export interface DemoMail {
  to: string;
  /** Path of the page the link in the mail opens. */
  path: string;
}

/** Returned when an account is created for somebody else: the account and its invitation mail. */
export interface CreatedAccount<TAccount> {
  account: TAccount;
  invitation: DemoMail;
}

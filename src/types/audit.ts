import type { UserRole } from "./user";

export const AUDIT_ACTIONS = [
  "auth.login",
  "auth.login_failed",
  "auth.signup",
  "auth.password_reset",
  "auth.password_changed",
  "auth.mfa_enabled",
  "auth.mfa_disabled",
  "auth.sessions_revoked",
  "user.invited",
  "user.updated",
  "user.deleted",
  "lab.created",
  "lab.updated",
  "lab.deleted",
  "product.created",
  "product.updated",
  "product.deleted",
  "plan.updated",
  "settings.updated",
  "billing.plan_changed",
  "billing.card_updated",
  "order.cancelled",
  "order.reassigned",
  "order.payout_updated",
  "order.remake_created",
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

/**
 * One security-relevant action, kept for the platform admin. Entries are only
 * ever appended and never name a patient.
 */
export interface AuditLog {
  _id: string;
  action: AuditAction;
  /** `_id` of the user who did it; `null` when nobody was signed in. */
  actorId: string | null;
  actorRole: UserRole | null;
  /** Name of the actor at that time, so the entry stays readable after a deletion. */
  actorName: string;
  /** What the action was done to, e.g. `user`, `order`. */
  entityType: string;
  entityId: string;
  /** One line a person can read, e.g. "Changed the plan from Starter to Pro". */
  summary: string;
  createdAt: string;
}

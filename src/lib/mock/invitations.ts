import type { DemoMail } from "@/lib/mock/accounts";
import type { Database } from "@/lib/mock/db";
import { createId } from "@/lib/mock/id";
import type { User } from "@/types/user";

/** How long an invitation to a new account works. */
export const INVITATION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Creates the invitation of an account that was made for somebody else and
 * returns the mail carrying it. An earlier invitation of the account stops working.
 */
export function createInvitation(db: Database, user: Pick<User, "_id" | "emailAddress">): DemoMail {
  const token = createId() + createId();
  db.invitations = db.invitations.filter((candidate) => candidate.userId !== user._id);
  db.invitations.push({
    token,
    userId: user._id,
    expiresAt: new Date(Date.now() + INVITATION_LIFETIME_MS).toISOString(),
    usedAt: null,
  });
  return { to: user.emailAddress, path: `/accept-invitation?token=${token}` };
}

/** Removes everything that only exists for an account: its links, sessions and notifications. */
export function removeAccountTraces(db: Database, userId: string): void {
  db.invitations = db.invitations.filter((entry) => entry.userId !== userId);
  db.resetTokens = db.resetTokens.filter((entry) => entry.userId !== userId);
  db.emailTokens = db.emailTokens.filter((entry) => entry.userId !== userId);
  db.sessions = db.sessions.filter((session) => session.userId !== userId);
  db.notifications = db.notifications.filter((notification) => notification.userId !== userId);
}

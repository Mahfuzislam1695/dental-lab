import type { Database } from "@/lib/mock/db";
import { createId } from "@/lib/mock/id";
import { SESSION_LIFETIME_MS, startSession } from "@/lib/session";
import type { User } from "@/types/user";

/** What the browser calls itself; servers read the same from the request. */
function currentUserAgent(): string {
  return typeof navigator === "undefined" ? "Unknown device" : navigator.userAgent;
}

/**
 * Opens a session for a user who has just proved who they are, and makes it
 * this browser's session. Sessions that have run out are dropped on the way.
 */
export function openSession(db: Database, user: Pick<User, "_id">): void {
  const now = Date.now();
  const token = `mock.${createId()}${createId()}`;
  db.sessions = db.sessions.filter((session) => new Date(session.expiresAt).getTime() > now);
  db.sessions.push({
    _id: token,
    userId: user._id,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + SESSION_LIFETIME_MS).toISOString(),
    userAgent: currentUserAgent(),
  });
  startSession(user._id, token);
}

/** Ends every session of a user, e.g. after a password reset. `exceptToken` keeps one open. */
export function closeSessions(db: Database, userId: string, exceptToken?: string | null): void {
  db.sessions = db.sessions.filter(
    (session) => session.userId !== userId || session._id === exceptToken
  );
}

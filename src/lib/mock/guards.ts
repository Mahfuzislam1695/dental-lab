import { ApiError } from "@/lib/api-error";
import type { Database } from "@/lib/mock/db";
import { endSession, getSessionToken, requireSessionUserId } from "@/lib/session";
import type { PublicUser, User } from "@/types/user";

/** Strips credentials and sign-in bookkeeping before a user record leaves the data layer. */
export function toPublicUser(user: User): PublicUser {
  const { password, failedLogins, lockedUntil, mfaSecret, mfaPendingSecret, ...publicUser } = user;
  return publicUser;
}

/** An account works only while it is active and, for an employee, while its lab is active too. */
export function isAccountActive(db: Database, user: User): boolean {
  if (user.status !== "ACTIVE") return false;
  if (!user.createId) return true;
  const owner = db.users.find((candidate) => candidate._id === user.createId);
  return owner?.status === "ACTIVE";
}

/** True while the browser's token names a session of this user that was not revoked or expired. */
function hasOpenSession(db: Database, userId: string): boolean {
  const token = getSessionToken();
  return db.sessions.some(
    (session) =>
      session._id === token && session.userId === userId && new Date(session.expiresAt) > new Date()
  );
}

/**
 * Resolves the signed-in user, ending the session if it was revoked or the
 * account no longer exists or was deactivated after signing in.
 */
export function requireCurrentUser(db: Database): User {
  const userId = requireSessionUserId();
  const user = db.users.find((candidate) => candidate._id === userId);
  if (!user || !isAccountActive(db, user) || !hasOpenSession(db, userId)) {
    endSession();
    throw new ApiError("UNAUTHORIZED", "You are not authorized");
  }
  return user;
}

export function findUserOrThrow(db: Database, id: string): User {
  const user = db.users.find((candidate) => candidate._id === id);
  if (!user) throw new ApiError("NOT_FOUND", "User not found");
  return user;
}

export function isEmailTaken(db: Database, emailAddress: string, exceptId?: string): boolean {
  const normalized = emailAddress.trim().toLowerCase();
  return db.users.some(
    (user) => user._id !== exceptId && user.emailAddress.toLowerCase() === normalized
  );
}

/** Every account that acts for a lab: the lab account itself and its employees. */
export function getLabMembers(db: Database, labId: string): User[] {
  return db.users.filter((user) => user._id === labId || user.createId === labId);
}

/** Platform staff: the admin and the admin's employees. */
export function getPlatformUsers(db: Database): User[] {
  return db.users.filter((user) => user.userRole === "admin" || user.userRole === "employee");
}

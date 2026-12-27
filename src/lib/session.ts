import { ApiError } from "@/lib/api-error";

/** Storage keys kept from the previous app so existing habits (and tooling) still apply. */
const USER_KEY = "uI";
const TOKEN_KEY = "accessToken";
const EXPIRES_KEY = "accessTokenExpiresAt";
/** Suffix the previous app appended to the stored user id. */
const USER_SUFFIX = "786";

/** A session ends this long after signing in. */
export const SESSION_LIFETIME_MS = 12 * 60 * 60 * 1000;

export function endSession(): void {
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(EXPIRES_KEY);
}

/** The signed-in user id, or `null` when there is no session or it has expired. */
export function getSessionUserId(): string | null {
  const raw = localStorage.getItem(USER_KEY);
  const token = localStorage.getItem(TOKEN_KEY);
  if (!raw || !token || !raw.endsWith(USER_SUFFIX)) return null;

  const expiresAt = Number(localStorage.getItem(EXPIRES_KEY));
  if (Number.isFinite(expiresAt) && expiresAt > 0 && expiresAt <= Date.now()) {
    endSession();
    return null;
  }
  return raw.slice(0, -USER_SUFFIX.length);
}

/** The token of this browser's session, or `null` when nobody is signed in. */
export function getSessionToken(): string | null {
  return getSessionUserId() === null ? null : localStorage.getItem(TOKEN_KEY);
}

export function startSession(userId: string, token: string): void {
  localStorage.setItem(USER_KEY, `${userId}${USER_SUFFIX}`);
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(EXPIRES_KEY, String(Date.now() + SESSION_LIFETIME_MS));
}

/** Returns the signed-in user id or throws the same failure an expired token would. */
export function requireSessionUserId(): string {
  const userId = getSessionUserId();
  if (!userId) throw new ApiError("UNAUTHORIZED", "You are not authorized");
  return userId;
}

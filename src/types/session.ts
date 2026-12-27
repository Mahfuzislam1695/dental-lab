/** One sign-in of a user on one browser. */
export interface Session {
  /** The opaque token the browser holds. */
  _id: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
  /** Browser and system the session was opened from, for the user to recognise it. */
  userAgent: string;
}

/** A session as its owner sees it in "Active sessions"; the token itself is never shown. */
export interface SessionInfo {
  /** Stable reference for revoking; not the token. */
  id: string;
  createdAt: string;
  expiresAt: string;
  userAgent: string;
  /** True for the session this request was made with. */
  current: boolean;
}

import { siteConfig } from "@/config/site";
import { ApiError } from "@/lib/api-error";
import { recordAudit } from "@/lib/mock/audit";
import { readDb, updateDb } from "@/lib/mock/db";
import { requireCurrentUser, toPublicUser } from "@/lib/mock/guards";
import { latency } from "@/lib/mock/latency";
import { closeSessions } from "@/lib/mock/sessions";
import { getSessionToken } from "@/lib/session";
import { generateTotpSecret, getTotpUri, verifyTotpCode } from "@/lib/totp";
import type { SessionInfo } from "@/types/session";
import type { PublicUser } from "@/types/user";

import { mfaCodeSchema, type MfaCodeInput } from "./schemas";

/** What an authenticator app needs to start producing codes for the account. */
export interface MfaSetup {
  /** Shared secret in base32, for typing into the app by hand. */
  secret: string;
  /** The same secret as an `otpauth://` address, for a QR code or a link. */
  uri: string;
}

/**
 * Starts setting up an authenticator app. The secret is only offered here; the
 * second factor is on once `enableMfa` has seen a code made with it.
 */
export async function setupMfa(): Promise<MfaSetup> {
  await latency();
  return updateDb((db) => {
    const me = requireCurrentUser(db);
    if (me.mfaEnabled) throw new ApiError("VALIDATION", "An authenticator app is already set up");
    const secret = generateTotpSecret();
    me.mfaPendingSecret = secret;
    return { secret, uri: getTotpUri(secret, me.emailAddress, siteConfig.name) };
  });
}

/** Switches the second factor on with the first code of the app. */
export async function enableMfa(input: MfaCodeInput): Promise<PublicUser> {
  await latency();
  const { code } = mfaCodeSchema.parse(input);
  const pending = requireCurrentUser(readDb()).mfaPendingSecret;
  const valid = pending !== null && (await verifyTotpCode(pending, code));

  return updateDb((db) => {
    const me = requireCurrentUser(db);
    if (!valid || me.mfaPendingSecret !== pending) {
      throw new ApiError("INVALID_TOKEN", "This code is not correct");
    }
    me.mfaEnabled = true;
    me.mfaSecret = pending;
    me.mfaPendingSecret = null;
    recordAudit(
      db,
      me,
      "auth.mfa_enabled",
      { type: "user", id: me._id },
      "Switched on two-step sign-in"
    );
    return toPublicUser(me);
  });
}

/** Switches the second factor off. A current code proves the app is still at hand. */
export async function disableMfa(input: MfaCodeInput): Promise<PublicUser> {
  await latency();
  const { code } = mfaCodeSchema.parse(input);
  const secret = requireCurrentUser(readDb()).mfaSecret;
  const valid = secret !== null && (await verifyTotpCode(secret, code));

  return updateDb((db) => {
    const me = requireCurrentUser(db);
    if (!me.mfaEnabled) throw new ApiError("VALIDATION", "No authenticator app is set up");
    if (!valid) throw new ApiError("INVALID_TOKEN", "This code is not correct");
    me.mfaEnabled = false;
    me.mfaSecret = null;
    me.mfaPendingSecret = null;
    recordAudit(
      db,
      me,
      "auth.mfa_disabled",
      { type: "user", id: me._id },
      "Switched off two-step sign-in"
    );
    return toPublicUser(me);
  });
}

/** Where the signed-in user is signed in, newest first. */
export async function listSessions(): Promise<SessionInfo[]> {
  await latency();
  const db = readDb();
  const me = requireCurrentUser(db);
  const token = getSessionToken();
  const now = new Date();
  return db.sessions
    .filter((session) => session.userId === me._id && new Date(session.expiresAt) > now)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((session) => ({
      // The token is the credential itself, so the list refers to sessions by their start.
      id: session.createdAt,
      createdAt: session.createdAt,
      expiresAt: session.expiresAt,
      userAgent: session.userAgent,
      current: session._id === token,
    }));
}

/** Signs the user out everywhere except in this browser. */
export async function revokeOtherSessions(): Promise<void> {
  await latency();
  updateDb((db) => {
    const me = requireCurrentUser(db);
    closeSessions(db, me._id, getSessionToken());
    recordAudit(
      db,
      me,
      "auth.sessions_revoked",
      { type: "user", id: me._id },
      "Signed out of all other sessions"
    );
  });
}

/** Signs the user out of one other session. */
export async function revokeSession(id: string): Promise<void> {
  await latency();
  updateDb((db) => {
    const me = requireCurrentUser(db);
    const token = getSessionToken();
    const session = db.sessions.find(
      (candidate) => candidate.userId === me._id && candidate.createdAt === id
    );
    if (!session) throw new ApiError("NOT_FOUND", "Session not found");
    if (session._id === token) {
      throw new ApiError("VALIDATION", "Use Logout to end the session of this browser");
    }
    db.sessions = db.sessions.filter((candidate) => candidate !== session);
  });
}

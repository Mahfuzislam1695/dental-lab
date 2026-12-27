import { DEFAULT_PLAN_ID } from "@/config/plans";
import { startSubscription } from "@/features/labs/api";
import { ApiError } from "@/lib/api-error";
import { newAccountDefaults, type CreatedAccount, type DemoMail } from "@/lib/mock/accounts";
import { recordAudit } from "@/lib/mock/audit";
import { readDb, resetDb, updateDb, type Database } from "@/lib/mock/db";
import { clearFiles } from "@/lib/mock/file-store";
import { isAccountActive, isEmailTaken, requireCurrentUser, toPublicUser } from "@/lib/mock/guards";
import { createId } from "@/lib/mock/id";
import { createInvitation } from "@/lib/mock/invitations";
import { latency } from "@/lib/mock/latency";
import { closeSessions, openSession } from "@/lib/mock/sessions";
import { ROLE_LABELS } from "@/lib/roles";
import { endSession, getSessionToken } from "@/lib/session";
import { verifyTotpCode } from "@/lib/totp";
import type { PublicUser, User, UserRole } from "@/types/user";

import {
  acceptInvitationSchema,
  forgotPasswordSchema,
  loginSchema,
  newsletterSchema,
  resetPasswordSchema,
  signupSchema,
  verifyEmailSchema,
  type AcceptInvitationInput,
  type ForgotPasswordInput,
  type LoginInput,
  type NewsletterInput,
  type ResetPasswordInput,
  type SignupInput,
  type VerifyEmailInput,
} from "./schemas";

/** Wrong passwords in a row before sign-in is paused. */
export const MAX_FAILED_LOGINS = 5;
/** How long sign-in stays paused after too many wrong passwords. */
export const LOCKOUT_MS = 60_000;
/** How long a password reset link works. */
const RESET_TOKEN_LIFETIME_MS = 30 * 60 * 1000;
/** How long the link that confirms an email address works. */
const EMAIL_TOKEN_LIFETIME_MS = 24 * 60 * 60 * 1000;

function findByEmail(users: User[], emailAddress: string): User | undefined {
  const normalized = emailAddress.toLowerCase();
  return users.find((candidate) => candidate.emailAddress.toLowerCase() === normalized);
}

const newToken = (): string => createId() + createId();

/** Counts a wrong password or code; too many in a row pause sign-in for the account. */
function countFailedLogin(db: Database, user: User): void {
  user.failedLogins += 1;
  if (user.failedLogins >= MAX_FAILED_LOGINS) {
    user.failedLogins = 0;
    user.lockedUntil = new Date(Date.now() + LOCKOUT_MS).toISOString();
  }
  recordAudit(db, user, "auth.login_failed", { type: "user", id: user._id }, "Failed sign-in");
}

/**
 * Signs a user in and opens a session. Five wrong passwords or codes in a row
 * pause sign-in for that account for a minute. An account with an
 * authenticator app answers `MFA_REQUIRED` until the request carries its code.
 */
export async function login(input: LoginInput): Promise<PublicUser> {
  await latency();
  const { emailAddress, password, code } = loginSchema.parse(input);

  // The code is checked up front because the check is asynchronous and the database update is not.
  const secret = findByEmail(readDb().users, emailAddress)?.mfaSecret;
  const codeIsValid = secret && code ? await verifyTotpCode(secret, code) : false;

  // Failed attempts must be saved, so the outcome is returned instead of thrown inside.
  const outcome = updateDb((db): PublicUser | ApiError => {
    const user = findByEmail(db.users, emailAddress);
    if (!user) {
      return new ApiError("USER_NOT_FOUND", "No user found. Please create an account");
    }
    if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
      return new ApiError("ACCOUNT_LOCKED", "Too many failed attempts. Try again in a minute");
    }
    // An invited account has no password until its owner chooses one.
    if (user.invitationPending || user.password !== password) {
      countFailedLogin(db, user);
      return new ApiError("WRONG_PASSWORD", "Password is not correct");
    }
    if (!isAccountActive(db, user)) return new ApiError("INACTIVE_USER", "Inactive user");
    if (user.mfaEnabled) {
      if (!code) return new ApiError("MFA_REQUIRED", "Enter the code of your authenticator app");
      if (!codeIsValid) {
        countFailedLogin(db, user);
        return new ApiError("INVALID_TOKEN", "This code is not correct");
      }
    }

    user.failedLogins = 0;
    user.lockedUntil = null;
    openSession(db, user);
    recordAudit(db, user, "auth.login", { type: "user", id: user._id }, "Signed in");
    return toPublicUser(user);
  });

  if (outcome instanceof ApiError) throw outcome;
  return outcome;
}

/** Stores a link that confirms the user's email address and returns the mail carrying it. */
function createVerificationMail(db: Database, user: User): DemoMail {
  const token = newToken();
  db.emailTokens = db.emailTokens.filter((candidate) => candidate.userId !== user._id);
  db.emailTokens.push({
    token,
    userId: user._id,
    expiresAt: new Date(Date.now() + EMAIL_TOKEN_LIFETIME_MS).toISOString(),
    usedAt: null,
  });
  return { to: user.emailAddress, path: `/verify-email?token=${token}` };
}

/**
 * Registers a new lab with a password of its own and signs it in. The email
 * address still has to be confirmed before the lab can pay for anything.
 */
export async function signup(input: SignupInput): Promise<PublicUser> {
  await latency();
  // The chosen plan is not part of the account: a paid plan starts only once it is paid for.
  const { planId, password, confirmPassword, acceptTerms, ...data } = signupSchema.parse(input);

  return updateDb((db) => {
    if (isEmailTaken(db, data.emailAddress)) {
      throw new ApiError("DUPLICATE_EMAIL", "Email address already exist");
    }
    const now = new Date().toISOString();
    const user: User = {
      ...data,
      ...newAccountDefaults(false),
      _id: createId(),
      userId: db.counters.userId++,
      password,
      termsAcceptedAt: now,
      lab: true,
      createdAt: now,
    };
    db.users.push(user);
    startSubscription(db, user._id, DEFAULT_PLAN_ID);
    createVerificationMail(db, user);
    openSession(db, user);
    recordAudit(
      db,
      user,
      "auth.signup",
      { type: "user", id: user._id },
      `Registered as ${ROLE_LABELS[user.userRole]}`
    );
    return toPublicUser(user);
  });
}

/**
 * Sends the signed-in user a new link that confirms their email address.
 * Returns the mail that would be sent, because this build has no mail server.
 */
export async function sendVerificationEmail(): Promise<DemoMail> {
  await latency();
  return updateDb((db) => {
    const me = requireCurrentUser(db);
    if (me.emailVerified) throw new ApiError("VALIDATION", "This email address is confirmed");
    return createVerificationMail(db, me);
  });
}

/** Confirms an email address with the link that was sent to it. Each link works once. */
export async function verifyEmail(input: VerifyEmailInput): Promise<void> {
  await latency();
  const { token } = verifyEmailSchema.parse(input);
  updateDb((db) => {
    const entry = db.emailTokens.find((candidate) => candidate.token === token);
    const user = entry && db.users.find((candidate) => candidate._id === entry.userId);
    if (!entry || !user || entry.usedAt || new Date(entry.expiresAt) <= new Date()) {
      throw new ApiError("INVALID_TOKEN", "This link is invalid or has expired");
    }
    entry.usedAt = new Date().toISOString();
    user.emailVerified = true;
  });
}

/** Refuses an action that needs a confirmed email address, such as paying. */
export function assertEmailVerified(user: User): void {
  if (!user.emailVerified) {
    throw new ApiError("EMAIL_NOT_VERIFIED", "Confirm your email address first");
  }
}

/** What the reset email would contain. There is no mail server, so the app shows it. */
export interface PasswordResetMail {
  to: string;
  /** Path of the page where the new password is chosen. */
  resetPath: string;
}

/**
 * Starts a password reset. Returns the mail that would be sent, or `null` when
 * no account uses the address; the UI answers the same way in both cases.
 */
export async function requestPasswordReset(
  input: ForgotPasswordInput
): Promise<PasswordResetMail | null> {
  await latency();
  const { emailAddress } = forgotPasswordSchema.parse(input);

  return updateDb((db) => {
    const user = findByEmail(db.users, emailAddress);
    // An invited account gets its password from the invitation, not from a reset.
    if (!user || user.invitationPending || !isAccountActive(db, user)) return null;

    const token = newToken();
    db.resetTokens = db.resetTokens.filter((candidate) => candidate.userId !== user._id);
    db.resetTokens.push({
      token,
      userId: user._id,
      expiresAt: new Date(Date.now() + RESET_TOKEN_LIFETIME_MS).toISOString(),
      usedAt: null,
    });
    return { to: user.emailAddress, resetPath: `/reset-password?token=${token}` };
  });
}

/** Sets a new password with a reset link. Each link works once and ends every open session. */
export async function resetPassword(input: ResetPasswordInput): Promise<void> {
  await latency();
  const { token, password } = resetPasswordSchema.parse(input);

  updateDb((db) => {
    const reset = db.resetTokens.find((candidate) => candidate.token === token);
    const user = reset && db.users.find((candidate) => candidate._id === reset.userId);
    if (!reset || !user || reset.usedAt || new Date(reset.expiresAt) <= new Date()) {
      throw new ApiError("INVALID_TOKEN", "This reset link is invalid or has expired");
    }
    reset.usedAt = new Date().toISOString();
    user.password = password;
    user.mustChangePassword = false;
    user.failedLogins = 0;
    user.lockedUntil = null;
    // The link reached the mailbox, which confirms the address as well.
    user.emailVerified = true;
    closeSessions(db, user._id);
    recordAudit(
      db,
      user,
      "auth.password_reset",
      { type: "user", id: user._id },
      "Reset the password with an emailed link"
    );
  });
}

/** Who an invitation is for, shown on the page where the invitee chooses a password. */
export interface InvitationDetails {
  emailAddress: string;
  /** Name of the lab the account belongs to, or of the platform. */
  organizationName: string;
  userRole: UserRole;
}

function findOpenInvitation(db: Database, token: string): User {
  const invitation = db.invitations.find((candidate) => candidate.token === token);
  const user = invitation && db.users.find((candidate) => candidate._id === invitation.userId);
  if (
    !invitation ||
    !user ||
    invitation.usedAt ||
    new Date(invitation.expiresAt) <= new Date() ||
    !isAccountActive(db, user)
  ) {
    throw new ApiError("INVALID_TOKEN", "This invitation is invalid or has expired");
  }
  return user;
}

export async function getInvitation(token: string): Promise<InvitationDetails> {
  await latency();
  const db = readDb();
  const user = findOpenInvitation(db, token);
  const owner = user.createId
    ? db.users.find((candidate) => candidate._id === user.createId)
    : user;
  return {
    emailAddress: user.emailAddress,
    organizationName: owner?.firstName ?? "",
    userRole: user.userRole,
  };
}

/** The invitee chooses a password; the account is then signed in and its address confirmed. */
export async function acceptInvitation(input: AcceptInvitationInput): Promise<PublicUser> {
  await latency();
  const { token, password } = acceptInvitationSchema.parse(input);

  return updateDb((db) => {
    const user = findOpenInvitation(db, token);
    const now = new Date().toISOString();
    for (const invitation of db.invitations) {
      if (invitation.token === token) invitation.usedAt = now;
    }
    user.password = password;
    user.invitationPending = false;
    user.emailVerified = true;
    user.termsAcceptedAt = now;
    openSession(db, user);
    return toPublicUser(user);
  });
}

/**
 * Sends the invitation of a pending account again. Only whoever may manage the
 * account: the admin who created it, or the platform admin for a lab.
 */
export async function resendInvitation(userId: string): Promise<CreatedAccount<PublicUser>> {
  await latency();
  return updateDb((db) => {
    const me = requireCurrentUser(db);
    const user = db.users.find((candidate) => candidate._id === userId);
    const manages =
      user !== undefined &&
      (user.createId === me._id || (me.userRole === "admin" && user.lab === true));
    if (!user || !manages) throw new ApiError("NOT_FOUND", "User not found");
    if (!user.invitationPending) {
      throw new ApiError("VALIDATION", "This account has already accepted its invitation");
    }
    return { account: toPublicUser(user), invitation: createInvitation(db, user) };
  });
}

/** Loads the signed-in user's profile. Throws `UNAUTHORIZED` when there is no valid session. */
export async function getProfile(): Promise<PublicUser> {
  await latency(150);
  return toPublicUser(requireCurrentUser(readDb()));
}

/** Ends this browser's session, on the server side too. */
export function logout(): void {
  const token = getSessionToken();
  if (token) {
    updateDb((db) => {
      db.sessions = db.sessions.filter((session) => session._id !== token);
    });
  }
  endSession();
}

/** Adds an address to the newsletter list. Signing up twice is not an error. */
export async function subscribeNewsletter(input: NewsletterInput): Promise<void> {
  await latency();
  const emailAddress = newsletterSchema.parse(input).emailAddress.toLowerCase();
  updateDb((db) => {
    if (!db.newsletter.includes(emailAddress)) db.newsletter.push(emailAddress);
  });
}

/** Takes an address off the newsletter list. An address that is not on it is not an error. */
export async function unsubscribeNewsletter(input: NewsletterInput): Promise<void> {
  await latency();
  const emailAddress = newsletterSchema.parse(input).emailAddress.toLowerCase();
  updateDb((db) => {
    db.newsletter = db.newsletter.filter((candidate) => candidate !== emailAddress);
  });
}

/** Restores the demo data set, removes uploaded files and signs out. */
export async function resetDemoData(): Promise<void> {
  resetDb();
  endSession();
  await clearFiles();
}

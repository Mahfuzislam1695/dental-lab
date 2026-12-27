import { DEFAULT_PLAN_ID } from "@/config/plans";
import { startSubscription } from "@/features/labs/api";
import { ApiError } from "@/lib/api-error";
import { newAccountDefaults } from "@/lib/mock/accounts";
import { readDb, resetDb, updateDb } from "@/lib/mock/db";
import { clearFiles } from "@/lib/mock/file-store";
import { isAccountActive, isEmailTaken, requireCurrentUser, toPublicUser } from "@/lib/mock/guards";
import { createId } from "@/lib/mock/id";
import { latency } from "@/lib/mock/latency";
import { endSession, startSession } from "@/lib/session";
import type { PublicUser, User } from "@/types/user";

import {
  forgotPasswordSchema,
  loginSchema,
  newsletterSchema,
  resetPasswordSchema,
  signupSchema,
  type ForgotPasswordInput,
  type LoginInput,
  type NewsletterInput,
  type ResetPasswordInput,
  type SignupInput,
} from "./schemas";

/** Wrong passwords in a row before sign-in is paused. */
export const MAX_FAILED_LOGINS = 5;
/** How long sign-in stays paused after too many wrong passwords. */
export const LOCKOUT_MS = 60_000;
/** How long a password reset link works. */
const RESET_TOKEN_LIFETIME_MS = 30 * 60 * 1000;

function findByEmail(users: User[], emailAddress: string): User | undefined {
  const normalized = emailAddress.toLowerCase();
  return users.find((candidate) => candidate.emailAddress.toLowerCase() === normalized);
}

/**
 * Signs a user in and opens a session. Five wrong passwords in a row pause
 * sign-in for that account for a minute.
 */
export async function login(input: LoginInput): Promise<PublicUser> {
  await latency();
  const { emailAddress, password } = loginSchema.parse(input);

  // Failed attempts must be saved, so the outcome is returned instead of thrown inside.
  const outcome = updateDb((db): PublicUser | ApiError => {
    const user = findByEmail(db.users, emailAddress);
    if (!user) {
      return new ApiError("USER_NOT_FOUND", "No user found. Please create an account");
    }
    if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
      return new ApiError("ACCOUNT_LOCKED", "Too many failed attempts. Try again in a minute");
    }
    if (user.password !== password) {
      user.failedLogins += 1;
      if (user.failedLogins >= MAX_FAILED_LOGINS) {
        user.failedLogins = 0;
        user.lockedUntil = new Date(Date.now() + LOCKOUT_MS).toISOString();
      }
      return new ApiError("WRONG_PASSWORD", "Password is not correct");
    }
    if (!isAccountActive(db, user)) return new ApiError("INACTIVE_USER", "Inactive user");

    user.failedLogins = 0;
    user.lockedUntil = null;
    return toPublicUser(user);
  });

  if (outcome instanceof ApiError) throw outcome;
  startSession(outcome._id, `mock.${createId()}`);
  return outcome;
}

/** Registers a new lab with a password of its own and signs it in. */
export async function signup(input: SignupInput): Promise<PublicUser> {
  await latency();
  // The chosen plan is not part of the account: a paid plan starts only once it is paid for.
  const { planId, password, confirmPassword, ...data } = signupSchema.parse(input);

  const account = updateDb((db) => {
    if (isEmailTaken(db, data.emailAddress)) {
      throw new ApiError("DUPLICATE_EMAIL", "Email address already exist");
    }
    const user: User = {
      ...data,
      ...newAccountDefaults(true),
      _id: createId(),
      userId: db.counters.userId++,
      password,
      lab: true,
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    startSubscription(db, user._id, DEFAULT_PLAN_ID);
    return toPublicUser(user);
  });

  startSession(account._id, `mock.${createId()}`);
  return account;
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
    if (!user || !isAccountActive(db, user)) return null;

    const token = createId() + createId();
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

/** Sets a new password with a reset link. Each link works once. */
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
  });
}

/** Loads the signed-in user's profile. Throws `UNAUTHORIZED` when there is no valid session. */
export async function getProfile(): Promise<PublicUser> {
  await latency(150);
  return toPublicUser(requireCurrentUser(readDb()));
}

export function logout(): void {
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

/** Restores the demo data set, removes uploaded files and signs out. */
export async function resetDemoData(): Promise<void> {
  resetDb();
  endSession();
  await clearFiles();
}

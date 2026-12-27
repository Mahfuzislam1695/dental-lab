import { describe, expect, it } from "vitest";

import { getBillingOverview } from "@/features/billing/api";
import { DEFAULT_PASSWORD } from "@/lib/mock/seed";
import { SESSION_LIFETIME_MS } from "@/lib/session";
import { advanceTime, MINUTE_MS } from "@/test/clock";
import { ACCOUNTS, expectApiError, signInAs } from "@/test/helpers";

import {
  getProfile,
  LOCKOUT_MS,
  login,
  logout,
  MAX_FAILED_LOGINS,
  requestPasswordReset,
  resetPassword,
  signup,
} from "./api";
import type { SignupInput } from "./schemas";

const WRONG_PASSWORD = "not-the-password";
const NEW_PASSWORD = "a-new-password";

/** Enters a wrong password `times` times, checking each attempt is refused as such. */
async function failLogin(emailAddress: string, times: number): Promise<void> {
  for (let attempt = 0; attempt < times; attempt++) {
    await expectApiError(login({ emailAddress, password: WRONG_PASSWORD }), "WRONG_PASSWORD");
  }
}

/** The token carried by a reset link. */
function tokenOf(resetPath: string): string {
  const token = new URLSearchParams(resetPath.split("?")[1]).get("token");
  if (!token) throw new Error(`No token in ${resetPath}`);
  return token;
}

/** Requests a reset link for an account that exists and returns its token. */
async function requestToken(emailAddress: string): Promise<string> {
  const mail = await requestPasswordReset({ emailAddress });
  if (!mail) throw new Error(`No reset mail for ${emailAddress}`);
  return tokenOf(mail.resetPath);
}

const NEW_LAB: SignupInput = {
  firstName: "Riverside Dental",
  emailAddress: "riverside@example.com",
  contactNumber: "5551234567",
  userRole: "clientAdmin",
  planId: "starter",
  password: "riverside-pass",
  confirmPassword: "riverside-pass",
  acceptTerms: true,
};

describe("login", () => {
  it("signs in with the right password and opens a session", async () => {
    const user = await signInAs(ACCOUNTS.admin);

    expect(user).toMatchObject({ emailAddress: ACCOUNTS.admin, userRole: "admin" });
    expect((await getProfile())._id).toBe(user._id);
  });

  it("never returns the password or the sign-in bookkeeping", async () => {
    const user = await signInAs(ACCOUNTS.admin);

    expect(user).not.toHaveProperty("password");
    expect(user).not.toHaveProperty("failedLogins");
    expect(user).not.toHaveProperty("lockedUntil");
    expect(await getProfile()).not.toHaveProperty("password");
  });

  it("ignores the case of the email address", async () => {
    const user = await signInAs("Admin@DentalLab.com");

    expect(user.emailAddress).toBe(ACCOUNTS.admin);
  });

  it("rejects an unknown email address", async () => {
    await expectApiError(signInAs("nobody@example.com"), "USER_NOT_FOUND");
    await expectApiError(getProfile(), "UNAUTHORIZED");
  });

  it("rejects a wrong password and opens no session", async () => {
    await expectApiError(
      login({ emailAddress: ACCOUNTS.admin, password: WRONG_PASSWORD }),
      "WRONG_PASSWORD"
    );
    await expectApiError(getProfile(), "UNAUTHORIZED");
  });

  it("rejects an inactive user even with the right password", async () => {
    await expectApiError(signInAs(ACCOUNTS.inactive), "INACTIVE_USER");
    await expectApiError(getProfile(), "UNAUTHORIZED");
  });
});

describe("login lockout", () => {
  it("locks the account after five wrong passwords in a row", async () => {
    await failLogin(ACCOUNTS.clientAdmin, MAX_FAILED_LOGINS);

    await expectApiError(signInAs(ACCOUNTS.clientAdmin), "ACCOUNT_LOCKED");
    await expectApiError(
      login({ emailAddress: ACCOUNTS.clientAdmin, password: WRONG_PASSWORD }),
      "ACCOUNT_LOCKED"
    );
  });

  it("does not lock after four wrong passwords", async () => {
    await failLogin(ACCOUNTS.clientAdmin, MAX_FAILED_LOGINS - 1);

    await expect(signInAs(ACCOUNTS.clientAdmin)).resolves.toMatchObject({
      emailAddress: ACCOUNTS.clientAdmin,
    });
  });

  it("locks only the account that was attacked", async () => {
    await failLogin(ACCOUNTS.clientAdmin, MAX_FAILED_LOGINS);

    await expect(signInAs(ACCOUNTS.serviceAdmin)).resolves.toMatchObject({
      emailAddress: ACCOUNTS.serviceAdmin,
    });
  });

  it("stays locked until a minute has passed, then lets the user in", async () => {
    await failLogin(ACCOUNTS.clientAdmin, MAX_FAILED_LOGINS);

    advanceTime(LOCKOUT_MS - 1);
    await expectApiError(signInAs(ACCOUNTS.clientAdmin), "ACCOUNT_LOCKED");

    advanceTime(1);
    await expect(signInAs(ACCOUNTS.clientAdmin)).resolves.toMatchObject({
      emailAddress: ACCOUNTS.clientAdmin,
    });
  });

  it("starts counting again after the lock has ended", async () => {
    await failLogin(ACCOUNTS.clientAdmin, MAX_FAILED_LOGINS);
    advanceTime(LOCKOUT_MS);

    await failLogin(ACCOUNTS.clientAdmin, MAX_FAILED_LOGINS - 1);
    await expect(signInAs(ACCOUNTS.clientAdmin)).resolves.toBeDefined();
  });

  it("clears the counter of wrong passwords on a successful login", async () => {
    await failLogin(ACCOUNTS.clientAdmin, MAX_FAILED_LOGINS - 1);
    await signInAs(ACCOUNTS.clientAdmin);
    await failLogin(ACCOUNTS.clientAdmin, MAX_FAILED_LOGINS - 1);

    await expect(signInAs(ACCOUNTS.clientAdmin)).resolves.toMatchObject({
      emailAddress: ACCOUNTS.clientAdmin,
    });
  });
});

describe("signup", () => {
  it("creates a lab account with its own password and signs it in", async () => {
    const lab = await signup(NEW_LAB);

    expect(lab).toMatchObject({
      firstName: "Riverside Dental",
      emailAddress: "riverside@example.com",
      userRole: "clientAdmin",
      lab: true,
      status: "ACTIVE",
      mustChangePassword: false,
    });
    expect(lab).not.toHaveProperty("password");
    expect(await getProfile()).toEqual(lab);
  });

  it("gives the new lab a subscription on the chosen plan", async () => {
    const lab = await signup(NEW_LAB);
    const overview = await getBillingOverview();

    expect(overview.subscription.labId).toBe(lab._id);
    expect(overview.plan.id).toBe("starter");
    expect(overview.seatsUsed).toBe(0);
    expect(overview.ordersThisMonth).toBe(0);
    expect(overview.invoices).toEqual([]);
  });

  // signup starts whichever plan is chosen without charging a card or writing an invoice.
  it("does not hand out a paid plan without a payment", async () => {
    await signup({ ...NEW_LAB, planId: "enterprise" });
    const overview = await getBillingOverview();

    expect(overview.plan.monthlyPrice === 0 || overview.invoices.length > 0).toBe(true);
  });

  it("lets the new lab sign in again with the password it chose", async () => {
    const lab = await signup(NEW_LAB);
    logout();

    const again = await login({
      emailAddress: NEW_LAB.emailAddress,
      password: NEW_LAB.password,
    });

    expect(again._id).toBe(lab._id);
  });

  it("gives each new account the next user number", async () => {
    const first = await signup(NEW_LAB);
    const second = await signup({ ...NEW_LAB, emailAddress: "second@example.com" });

    expect(second.userId).toBe(first.userId + 1);
  });

  it("rejects an email address that is already in use", async () => {
    await expectApiError(
      signup({ ...NEW_LAB, emailAddress: ACCOUNTS.clientAdmin }),
      "DUPLICATE_EMAIL"
    );
    await expectApiError(getProfile(), "UNAUTHORIZED");
  });

  it("treats email addresses that differ only in case as the same", async () => {
    await expectApiError(
      signup({ ...NEW_LAB, emailAddress: "CLIENT@dentallab.com" }),
      "DUPLICATE_EMAIL"
    );
  });

  it("rejects passwords that do not match", async () => {
    await expect(signup({ ...NEW_LAB, confirmPassword: "something-else" })).rejects.toThrow(
      "Passwords do not match"
    );
    await expectApiError(signInAs(NEW_LAB.emailAddress, NEW_LAB.password), "USER_NOT_FOUND");
  });
});

describe("password reset", () => {
  it("returns the reset mail for a known address", async () => {
    const mail = await requestPasswordReset({ emailAddress: ACCOUNTS.clientAdmin });

    expect(mail?.to).toBe(ACCOUNTS.clientAdmin);
    expect(mail?.resetPath).toMatch(/^\/reset-password\?token=[0-9a-f]{48}$/);
  });

  it("returns null for an unknown address", async () => {
    expect(await requestPasswordReset({ emailAddress: "nobody@example.com" })).toBeNull();
  });

  it("returns null for an inactive account", async () => {
    expect(await requestPasswordReset({ emailAddress: ACCOUNTS.inactive })).toBeNull();
  });

  it("sets the new password with the token", async () => {
    const token = await requestToken(ACCOUNTS.clientAdmin);

    await resetPassword({ token, password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD });

    await expect(signInAs(ACCOUNTS.clientAdmin, NEW_PASSWORD)).resolves.toMatchObject({
      emailAddress: ACCOUNTS.clientAdmin,
    });
    await expectApiError(signInAs(ACCOUNTS.clientAdmin, DEFAULT_PASSWORD), "WRONG_PASSWORD");
  });

  it("does not sign the user in", async () => {
    const token = await requestToken(ACCOUNTS.clientAdmin);
    await resetPassword({ token, password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD });

    await expectApiError(getProfile(), "UNAUTHORIZED");
  });

  it("accepts each token only once", async () => {
    const token = await requestToken(ACCOUNTS.clientAdmin);
    await resetPassword({ token, password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD });

    await expectApiError(
      resetPassword({ token, password: "another-password", confirmPassword: "another-password" }),
      "INVALID_TOKEN"
    );
    await expect(signInAs(ACCOUNTS.clientAdmin, NEW_PASSWORD)).resolves.toBeDefined();
  });

  it("accepts a token just before it expires", async () => {
    const token = await requestToken(ACCOUNTS.clientAdmin);
    advanceTime(30 * MINUTE_MS - 1);

    await expect(
      resetPassword({ token, password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD })
    ).resolves.toBeUndefined();
  });

  it("rejects a token after thirty minutes and keeps the old password", async () => {
    const token = await requestToken(ACCOUNTS.clientAdmin);
    advanceTime(30 * MINUTE_MS);

    await expectApiError(
      resetPassword({ token, password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD }),
      "INVALID_TOKEN"
    );
    await expect(signInAs(ACCOUNTS.clientAdmin, DEFAULT_PASSWORD)).resolves.toBeDefined();
  });

  it("rejects a token that was never issued", async () => {
    await requestToken(ACCOUNTS.clientAdmin);

    await expectApiError(
      resetPassword({
        token: "0".repeat(48),
        password: NEW_PASSWORD,
        confirmPassword: NEW_PASSWORD,
      }),
      "INVALID_TOKEN"
    );
  });

  it("cancels an earlier link when a new one is requested", async () => {
    const first = await requestToken(ACCOUNTS.clientAdmin);
    const second = await requestToken(ACCOUNTS.clientAdmin);

    await expectApiError(
      resetPassword({ token: first, password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD }),
      "INVALID_TOKEN"
    );
    await expect(
      resetPassword({ token: second, password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD })
    ).resolves.toBeUndefined();
  });

  it("lifts a lockout", async () => {
    await failLogin(ACCOUNTS.clientAdmin, MAX_FAILED_LOGINS);
    const token = await requestToken(ACCOUNTS.clientAdmin);

    await resetPassword({ token, password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD });

    await expect(signInAs(ACCOUNTS.clientAdmin, NEW_PASSWORD)).resolves.toBeDefined();
  });
});

describe("session", () => {
  it("rejects the profile request when nobody is signed in", async () => {
    await expectApiError(getProfile(), "UNAUTHORIZED");
  });

  it("stays valid until twelve hours after signing in", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    advanceTime(SESSION_LIFETIME_MS - 1);

    await expect(getProfile()).resolves.toMatchObject({ emailAddress: ACCOUNTS.clientAdmin });
  });

  it("expires twelve hours after signing in", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    advanceTime(SESSION_LIFETIME_MS);

    await expectApiError(getProfile(), "UNAUTHORIZED");
  });

  it("is not extended by using the app", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    advanceTime(SESSION_LIFETIME_MS - MINUTE_MS);
    await getProfile();
    advanceTime(MINUTE_MS);

    await expectApiError(getProfile(), "UNAUTHORIZED");
  });

  it("starts a fresh twelve hours with a new login", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    advanceTime(SESSION_LIFETIME_MS);
    await signInAs(ACCOUNTS.clientAdmin);
    advanceTime(SESSION_LIFETIME_MS - 1);

    await expect(getProfile()).resolves.toBeDefined();
  });

  it("ends at logout", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    logout();

    await expectApiError(getProfile(), "UNAUTHORIZED");
  });
});

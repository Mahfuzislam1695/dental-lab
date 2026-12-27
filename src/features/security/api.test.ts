import { describe, expect, it } from "vitest";

import {
  getProfile,
  login,
  logout,
  requestPasswordReset,
  resetPassword,
} from "@/features/auth/api";
import { listOrders } from "@/features/orders/api";
import { changePassword } from "@/features/users/api";
import { DEFAULT_PASSWORD } from "@/lib/mock/seed";
import { getSessionToken, SESSION_LIFETIME_MS, startSession } from "@/lib/session";
import { getTotpCode } from "@/lib/totp";
import { advanceTime, MINUTE_MS } from "@/test/clock";
import { ACCOUNTS, expectApiError, signInAs } from "@/test/helpers";

import {
  disableMfa,
  enableMfa,
  listSessions,
  revokeOtherSessions,
  revokeSession,
  setupMfa,
} from "./api";

const NEW_PASSWORD = "a-new-password";

/** Signs in and switches two-step sign-in on; returns the authenticator's secret. */
async function enableMfaFor(emailAddress: string): Promise<string> {
  await signInAs(emailAddress);
  const { secret } = await setupMfa();
  await enableMfa({ code: await getTotpCode(secret) });
  return secret;
}

/** The token of this browser's session; fails the test when nobody is signed in. */
function currentToken(): string {
  const token = getSessionToken();
  if (!token) throw new Error("Nobody is signed in");
  return token;
}

describe("two-step sign-in", () => {
  it("offers a secret and the address an authenticator app reads", async () => {
    await signInAs(ACCOUNTS.clientAdmin);

    const { secret, uri } = await setupMfa();

    expect(secret).toMatch(/^[A-Z2-7]{32}$/);
    expect(uri).toContain(`secret=${secret}`);
    expect(uri).toContain(encodeURIComponent(ACCOUNTS.clientAdmin));
    expect((await getProfile()).mfaEnabled).toBe(false);
  });

  it("is switched on by the first correct code", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const { secret } = await setupMfa();

    await expectApiError(enableMfa({ code: "000000" }), "INVALID_TOKEN");
    const user = await enableMfa({ code: await getTotpCode(secret) });

    expect(user.mfaEnabled).toBe(true);
    expect(user).not.toHaveProperty("mfaSecret");
    expect(user).not.toHaveProperty("mfaPendingSecret");
  });

  it("cannot be set up twice", async () => {
    await enableMfaFor(ACCOUNTS.clientAdmin);

    await expectApiError(setupMfa(), "VALIDATION");
  });

  it("asks for the code after the password", async () => {
    const secret = await enableMfaFor(ACCOUNTS.clientAdmin);
    logout();
    const credentials = { emailAddress: ACCOUNTS.clientAdmin, password: DEFAULT_PASSWORD };

    await expectApiError(login(credentials), "MFA_REQUIRED");
    await expectApiError(getProfile(), "UNAUTHORIZED");

    const user = await login({ ...credentials, code: await getTotpCode(secret) });
    expect(user.emailAddress).toBe(ACCOUNTS.clientAdmin);
    expect((await getProfile())._id).toBe(user._id);
  });

  it("does not reveal that a code is needed while the password is wrong", async () => {
    await enableMfaFor(ACCOUNTS.clientAdmin);
    logout();

    await expectApiError(
      login({ emailAddress: ACCOUNTS.clientAdmin, password: "not-the-password" }),
      "WRONG_PASSWORD"
    );
  });

  it("rejects a wrong code and locks the account after five of them", async () => {
    await enableMfaFor(ACCOUNTS.clientAdmin);
    logout();
    const attempt = {
      emailAddress: ACCOUNTS.clientAdmin,
      password: DEFAULT_PASSWORD,
      code: "000000",
    };

    for (let wrong = 0; wrong < 5; wrong++) {
      await expectApiError(login(attempt), "INVALID_TOKEN");
    }
    await expectApiError(login(attempt), "ACCOUNT_LOCKED");
  });

  it("is switched off with a current code only", async () => {
    const secret = await enableMfaFor(ACCOUNTS.clientAdmin);

    await expectApiError(disableMfa({ code: "000000" }), "INVALID_TOKEN");
    expect((await disableMfa({ code: await getTotpCode(secret) })).mfaEnabled).toBe(false);

    logout();
    await expect(signInAs(ACCOUNTS.clientAdmin)).resolves.toBeDefined();
  });

  it("has nothing to switch off when it is not on", async () => {
    await signInAs(ACCOUNTS.clientAdmin);

    await expectApiError(disableMfa({ code: "123456" }), "VALIDATION");
  });
});

describe("sessions", () => {
  it("lists where the user is signed in, the current one marked", async () => {
    const user = await signInAs(ACCOUNTS.clientAdmin);
    advanceTime(MINUTE_MS);
    await signInAs(ACCOUNTS.clientAdmin);

    const sessions = await listSessions();

    expect(sessions).toHaveLength(2);
    expect(sessions.map((session) => session.current)).toEqual([true, false]);
    expect(JSON.stringify(sessions)).not.toContain(currentToken());
    expect(user._id).toBeDefined();
  });

  it("does not list the sessions of other users", async () => {
    await signInAs(ACCOUNTS.admin);
    await signInAs(ACCOUNTS.clientAdmin);

    expect(await listSessions()).toHaveLength(1);
  });

  it("ends the other sessions and keeps this one", async () => {
    const user = await signInAs(ACCOUNTS.clientAdmin);
    const earlier = currentToken();
    advanceTime(MINUTE_MS);
    await signInAs(ACCOUNTS.clientAdmin);
    const current = currentToken();

    await revokeOtherSessions();

    expect(await listSessions()).toHaveLength(1);
    startSession(user._id, earlier);
    await expectApiError(listOrders(), "UNAUTHORIZED");
    startSession(user._id, current);
    await expect(listOrders()).resolves.toBeDefined();
  });

  it("ends one other session, but not the current one", async () => {
    const user = await signInAs(ACCOUNTS.clientAdmin);
    const earlier = currentToken();
    advanceTime(MINUTE_MS);
    await signInAs(ACCOUNTS.clientAdmin);
    const [current, other] = await listSessions();

    await expectApiError(revokeSession(current.id), "VALIDATION");
    await expectApiError(revokeSession("no-such-session"), "NOT_FOUND");
    await revokeSession(other.id);

    expect(await listSessions()).toHaveLength(1);
    startSession(user._id, earlier);
    await expectApiError(listOrders(), "UNAUTHORIZED");
  });

  it("rejects a token that was never issued", async () => {
    const user = await signInAs(ACCOUNTS.clientAdmin);

    startSession(user._id, "made-up-token");

    await expectApiError(listOrders(), "UNAUTHORIZED");
  });

  it("drops a session that has run out", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    advanceTime(SESSION_LIFETIME_MS + MINUTE_MS);
    await signInAs(ACCOUNTS.clientAdmin);

    expect(await listSessions()).toHaveLength(1);
  });

  it("is ended on the server by logging out", async () => {
    const user = await signInAs(ACCOUNTS.clientAdmin);
    const token = currentToken();

    logout();

    startSession(user._id, token);
    await expectApiError(listOrders(), "UNAUTHORIZED");
  });

  it("ends the other sessions when the password is changed", async () => {
    const user = await signInAs(ACCOUNTS.clientAdmin);
    const earlier = currentToken();
    advanceTime(MINUTE_MS);
    await signInAs(ACCOUNTS.clientAdmin);

    await changePassword({
      currentPassword: DEFAULT_PASSWORD,
      newPassword: NEW_PASSWORD,
      conPassword: NEW_PASSWORD,
    });

    await expect(listOrders()).resolves.toBeDefined();
    startSession(user._id, earlier);
    await expectApiError(listOrders(), "UNAUTHORIZED");
  });

  it("ends every session when the password is reset by email", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const mail = await requestPasswordReset({ emailAddress: ACCOUNTS.clientAdmin });
    const token = new URLSearchParams(mail?.resetPath.split("?")[1]).get("token") ?? "";

    await resetPassword({ token, password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD });

    await expectApiError(listOrders(), "UNAUTHORIZED");
  });
});

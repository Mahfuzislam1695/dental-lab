import { describe, expect, it } from "vitest";

import { changePlan } from "@/features/billing/api";
import { createLab } from "@/features/labs/api";
import { createEmployee, updateEmployee, updateProfile } from "@/features/users/api";
import { INVITATION_LIFETIME_MS } from "@/lib/mock/invitations";
import { TEST_CARD } from "@/lib/payment";
import { advanceTime, DAY_MS, HOUR_MS } from "@/test/clock";
import {
  acceptInvitationOf,
  ACCOUNTS,
  expectApiError,
  INVITEE_PASSWORD,
  signInAs,
  tokenOfMail,
} from "@/test/helpers";

import {
  acceptInvitation,
  getInvitation,
  getProfile,
  logout,
  requestPasswordReset,
  resendInvitation,
  sendVerificationEmail,
  signup,
  verifyEmail,
} from "./api";
import type { SignupInput } from "./schemas";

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

const EMPLOYEE = {
  firstName: "Ava Collins",
  emailAddress: "ava.collins@example.com",
  contactNumber: "5550001111",
  userRole: "clientEmployee" as const,
};

describe("terms of service", () => {
  it("records when a new lab accepted them", async () => {
    const lab = await signup(NEW_LAB);

    expect(lab.termsAcceptedAt).toBe(new Date().toISOString());
  });

  it("refuses a sign-up that does not accept them", async () => {
    await expect(signup({ ...NEW_LAB, acceptTerms: false })).rejects.toThrow(
      "Please accept the terms and the privacy policy"
    );
  });
});

describe("email verification", () => {
  it("starts a new lab with an unconfirmed address", async () => {
    expect((await signup(NEW_LAB)).emailVerified).toBe(false);
  });

  it("confirms the address with the link that was sent", async () => {
    await signup(NEW_LAB);
    const mail = await sendVerificationEmail();
    expect(mail.to).toBe(NEW_LAB.emailAddress);

    await verifyEmail({ token: tokenOfMail(mail) });

    expect((await getProfile()).emailVerified).toBe(true);
  });

  it("accepts each link once, and only the newest", async () => {
    await signup(NEW_LAB);
    const first = tokenOfMail(await sendVerificationEmail());
    const second = tokenOfMail(await sendVerificationEmail());

    await expectApiError(verifyEmail({ token: first }), "INVALID_TOKEN");
    await verifyEmail({ token: second });
    await expectApiError(verifyEmail({ token: second }), "INVALID_TOKEN");
  });

  it("rejects a link that is older than a day", async () => {
    await signup(NEW_LAB);
    const token = tokenOfMail(await sendVerificationEmail());
    advanceTime(DAY_MS + HOUR_MS);

    await expectApiError(verifyEmail({ token }), "INVALID_TOKEN");
  });

  it("has nothing to send to a confirmed address", async () => {
    await signInAs(ACCOUNTS.clientAdmin);

    await expectApiError(sendVerificationEmail(), "VALIDATION");
  });

  it("is needed before a paid plan can be bought", async () => {
    await signup(NEW_LAB);

    await expectApiError(changePlan({ planId: "pro", card: TEST_CARD }), "EMAIL_NOT_VERIFIED");

    await verifyEmail({ token: tokenOfMail(await sendVerificationEmail()) });
    expect((await changePlan({ planId: "pro", card: TEST_CARD })).plan.id).toBe("pro");
  });

  it("has to be repeated after the address was changed", async () => {
    const me = await signInAs(ACCOUNTS.clientEmployee);

    const updated = await updateProfile({
      firstName: me.firstName,
      emailAddress: "mia.new@example.com",
      contactNumber: me.contactNumber,
      toothNumbering: "fdi",
      country: "",
      stateName: "",
      city: "",
      zipCode: "",
    });

    expect(updated.emailVerified).toBe(false);
  });
});

describe("invitations", () => {
  it("tell the invitee which lab the account belongs to", async () => {
    const lab = await signInAs(ACCOUNTS.clientAdmin);
    const { invitation } = await createEmployee(EMPLOYEE);
    logout();

    expect(await getInvitation(tokenOfMail(invitation))).toEqual({
      emailAddress: EMPLOYEE.emailAddress,
      organizationName: lab.firstName,
      userRole: "clientEmployee",
    });
  });

  it("sign the invitee in with the chosen password and record the terms", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const created = await createEmployee(EMPLOYEE);
    logout();

    const employee = await acceptInvitationOf(created);

    expect(employee).toMatchObject({
      emailAddress: EMPLOYEE.emailAddress,
      invitationPending: false,
      emailVerified: true,
      termsAcceptedAt: new Date().toISOString(),
    });
    expect((await getProfile())._id).toBe(employee._id);
  });

  it("work only once", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const created = await createEmployee(EMPLOYEE);
    await acceptInvitationOf(created);

    await expectApiError(acceptInvitationOf(created), "INVALID_TOKEN");
    await expectApiError(getInvitation(tokenOfMail(created.invitation)), "INVALID_TOKEN");
  });

  it("expire after a week", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const created = await createEmployee(EMPLOYEE);
    advanceTime(INVITATION_LIFETIME_MS + HOUR_MS);

    await expectApiError(acceptInvitationOf(created), "INVALID_TOKEN");
  });

  it("need the terms to be accepted and matching passwords", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const token = tokenOfMail((await createEmployee(EMPLOYEE)).invitation);
    const input = { token, password: INVITEE_PASSWORD, confirmPassword: INVITEE_PASSWORD };

    await expect(acceptInvitation({ ...input, acceptTerms: false })).rejects.toThrow(
      "Please accept the terms and the privacy policy"
    );
    await expect(
      acceptInvitation({ ...input, confirmPassword: "something-else", acceptTerms: true })
    ).rejects.toThrow("Passwords do not match");
  });

  it("stop working for an account that was deactivated", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const created = await createEmployee(EMPLOYEE);
    await updateEmployee(created.account._id, { ...EMPLOYEE, status: "INACTIVE" });

    await expectApiError(acceptInvitationOf(created), "INVALID_TOKEN");
  });

  it("can be sent again by the admin, which retires the earlier link", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const created = await createEmployee(EMPLOYEE);

    const again = await resendInvitation(created.account._id);

    expect(again.invitation.path).not.toBe(created.invitation.path);
    await expectApiError(acceptInvitationOf(created), "INVALID_TOKEN");
    await expect(acceptInvitationOf(again)).resolves.toBeDefined();
  });

  it("cannot be sent again once accepted, or for somebody else's employee", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const created = await createEmployee(EMPLOYEE);

    await signInAs(ACCOUNTS.otherClientAdmin);
    await expectApiError(resendInvitation(created.account._id), "NOT_FOUND");

    await acceptInvitationOf(created);
    await signInAs(ACCOUNTS.clientAdmin);
    await expectApiError(resendInvitation(created.account._id), "VALIDATION");
  });

  it("are how a lab created by the platform admin gets its password", async () => {
    await signInAs(ACCOUNTS.admin);
    const created = await createLab({
      firstName: "Harbour Dental Lab",
      emailAddress: "harbour@example.com",
      contactNumber: "5557654321",
      userRole: "serviceAdmin",
      labCapacity: "10",
      country: "USA",
      stateName: "Oregon",
      city: "Portland",
      zipCode: "97201",
    });
    expect(created.account.invitationPending).toBe(true);
    await expect(resendInvitation(created.account._id)).resolves.toBeDefined();

    const again = await resendInvitation(created.account._id);
    const lab = await acceptInvitationOf(again);

    expect(lab).toMatchObject({ userRole: "serviceAdmin", lab: true, invitationPending: false });
  });

  it("are not replaced by a password reset", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    await createEmployee(EMPLOYEE);

    expect(await requestPasswordReset({ emailAddress: EMPLOYEE.emailAddress })).toBeNull();
  });
});

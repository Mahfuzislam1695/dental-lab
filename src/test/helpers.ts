import { expect } from "vitest";

import { acceptInvitation, login } from "@/features/auth/api";
import { listOrders } from "@/features/orders/api";
import type { ApiErrorCode } from "@/lib/api-error";
import type { CreatedAccount, DemoMail } from "@/lib/mock/accounts";
import { DEFAULT_PASSWORD } from "@/lib/mock/seed";
import type { Order } from "@/types/order";
import type { PublicUser } from "@/types/user";

/** Email addresses of the seeded accounts the tests sign in with. */
export const ACCOUNTS = {
  admin: "admin@dentallab.com",
  employee: "employee@dentallab.com",
  /** Client lab on the Pro plan, with one employee. */
  clientAdmin: "client@dentallab.com",
  clientEmployee: "client.employee@dentallab.com",
  /** Second client lab, on the Starter plan and without employees. */
  otherClientAdmin: "bright@dentallab.com",
  /** Service lab with a capacity of 40. */
  serviceAdmin: "service@dentallab.com",
  serviceEmployee: "service.employee@dentallab.com",
  /** Second service lab, with a capacity of 25. */
  otherServiceAdmin: "crownmasters@dentallab.com",
  newLab: "newlab@dentallab.com",
  inactive: "inactive@dentallab.com",
} as const;

/** Signs in through the real login, replacing whoever was signed in before. */
export function signInAs(
  emailAddress: string,
  password: string = DEFAULT_PASSWORD
): Promise<PublicUser> {
  return login({ emailAddress, password });
}

/** Asserts that a data layer call fails with the given stable error code. */
export async function expectApiError(promise: Promise<unknown>, code: ApiErrorCode): Promise<void> {
  await expect(promise).rejects.toMatchObject({ name: "ApiError", code });
}

/**
 * Every stored order, unredacted, read as the platform admin. Leaves the admin
 * signed in, so sign in as the account under test afterwards.
 */
export async function listAllOrders(): Promise<Order[]> {
  await signInAs(ACCOUNTS.admin);
  return listOrders();
}

/** The first seeded order that matches, read as the platform admin (who stays signed in). */
export async function findSeedOrder(matches: (order: Order) => boolean): Promise<Order> {
  const order = (await listAllOrders()).find(matches);
  if (!order) throw new Error("The seed has no order matching the test's needs");
  return order;
}

/** The token carried by the link of a demo mail. */
export function tokenOfMail(mail: DemoMail): string {
  const token = new URLSearchParams(mail.path.split("?")[1]).get("token");
  if (!token) throw new Error(`No token in ${mail.path}`);
  return token;
}

/** Password that invited accounts choose in tests. */
export const INVITEE_PASSWORD = "invitee-pass-1";

/**
 * Accepts the invitation of an account that was created for somebody else, as
 * the invitee would. Leaves the invitee signed in.
 */
export function acceptInvitationOf(
  created: CreatedAccount<PublicUser>,
  password: string = INVITEE_PASSWORD
): Promise<PublicUser> {
  return acceptInvitation({
    token: tokenOfMail(created.invitation),
    password,
    confirmPassword: password,
    acceptTerms: true,
  });
}

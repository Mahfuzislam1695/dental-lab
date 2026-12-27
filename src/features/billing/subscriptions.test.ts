import { describe, expect, it } from "vitest";

import { DECLINED_CARD_NUMBER, TEST_CARD } from "@/lib/payment";
import { advanceTime, DAY_MS } from "@/test/clock";
import { ACCOUNTS, expectApiError, signInAs } from "@/test/helpers";

import {
  changePlan,
  getBillingOverview,
  getEntitlements,
  getSubscriptionReport,
  listPlans,
  removePaymentMethod,
  savePaymentMethod,
  updatePlan,
} from "./api";
import { PAST_DUE_GRACE_DAYS } from "./limits";
import type { PlanInput } from "./schemas";

const PRO_PRICE = 4_900;
const DECLINED_CARD = { ...TEST_CARD, number: DECLINED_CARD_NUMBER };

/** The tests start on 11 March 2026; this many days later it is April. */
const INTO_NEXT_MONTH = 25 * DAY_MS;

/**
 * Lets the current month end. The demo data is dated from its first read, so
 * it has to exist before the clock moves.
 */
async function startNextMonth(): Promise<void> {
  await listPlans();
  advanceTime(INTO_NEXT_MONTH);
}

const PRO_TERMS: PlanInput = {
  name: "Pro",
  description: "For growing labs with a full team.",
  monthlyPrice: "59.50",
  seats: "15",
  ordersPerMonth: "",
  capabilities: ["analytics"],
  features: "Up to 15 employee accounts\n\n  Unlimited orders  ",
};

describe("plans", () => {
  it("can be read without signing in", async () => {
    expect((await listPlans()).map((plan) => plan.id)).toEqual(["starter", "pro", "enterprise"]);
  });

  it("are changed by the platform admin, for every lab on the plan", async () => {
    await signInAs(ACCOUNTS.admin);

    const plan = await updatePlan("pro", PRO_TERMS);

    expect(plan).toMatchObject({
      id: "pro",
      monthlyPrice: 5_950,
      seats: 15,
      ordersPerMonth: null,
      capabilities: ["analytics"],
      features: ["Up to 15 employee accounts", "Unlimited orders"],
    });
    await signInAs(ACCOUNTS.clientAdmin);
    const overview = await getBillingOverview();
    expect(overview.plan.seats).toBe(15);
    expect(overview.nextCharge?.amount).toBe(5_950);
  });

  it.each([ACCOUNTS.employee, ACCOUNTS.clientAdmin, ACCOUNTS.serviceAdmin])(
    "cannot be changed by %s",
    async (email) => {
      await signInAs(email);

      await expectApiError(updatePlan("pro", PRO_TERMS), "UNAUTHORIZED");
    }
  );

  it("reject a price that is not an amount", async () => {
    await signInAs(ACCOUNTS.admin);

    await expect(updatePlan("pro", { ...PRO_TERMS, monthlyPrice: "free" })).rejects.toThrow(
      "Price must be an amount like 49 or 49.00"
    );
  });
});

describe("entitlements", () => {
  it("give platform staff everything, on no plan", async () => {
    await signInAs(ACCOUNTS.employee);

    expect(await getEntitlements()).toEqual({
      plan: null,
      capabilities: ["analytics", "csvExport", "scanViewer"],
    });
  });

  it("follow the plan of the lab, for its employees too", async () => {
    await signInAs(ACCOUNTS.clientEmployee);
    expect((await getEntitlements()).capabilities).toEqual([
      "analytics",
      "csvExport",
      "scanViewer",
    ]);

    await signInAs(ACCOUNTS.otherClientAdmin);
    expect(await getEntitlements()).toMatchObject({ plan: { id: "starter" }, capabilities: [] });
  });

  it("change with the plan", async () => {
    await signInAs(ACCOUNTS.otherClientAdmin);

    await changePlan({ planId: "pro", card: TEST_CARD });

    expect((await getEntitlements()).capabilities).toContain("analytics");
  });
});

describe("the card on file", () => {
  it("is the card a paid plan was bought with, without its number", async () => {
    await signInAs(ACCOUNTS.otherClientAdmin);

    const overview = await changePlan({ planId: "pro", card: TEST_CARD });

    expect(overview.paymentMethod).toMatchObject({
      brand: "Visa",
      last4: "4242",
      expMonth: 12,
      expYear: 2034,
    });
    expect(JSON.stringify(overview)).not.toContain("4242424242424242");
    expect(overview.paymentMethod).not.toHaveProperty("declines");
  });

  it("pays for the next plan change without being typed in again", async () => {
    await signInAs(ACCOUNTS.clientAdmin);

    const overview = await changePlan({ planId: "enterprise" });

    expect(overview.plan.id).toBe("enterprise");
    expect(overview.invoices[0]).toMatchObject({ planId: "enterprise", last4: "4242" });
  });

  it("is required for a paid plan when none is on file", async () => {
    await signInAs(ACCOUNTS.otherClientAdmin);

    await expectApiError(changePlan({ planId: "pro" }), "VALIDATION");
  });

  it("can be replaced", async () => {
    await signInAs(ACCOUNTS.clientAdmin);

    const overview = await savePaymentMethod({
      number: "5555 5555 5555 4444",
      expiry: "08/30",
      cvc: "321",
    });

    expect(overview.paymentMethod).toMatchObject({
      brand: "Mastercard",
      last4: "4444",
      expMonth: 8,
      expYear: 2030,
    });
  });

  it("can only be removed on the free plan", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    await expectApiError(removePaymentMethod(), "VALIDATION");

    await changePlan({ planId: "starter" });

    expect((await removePaymentMethod()).paymentMethod).toBeNull();
  });

  it.each([ACCOUNTS.clientEmployee, ACCOUNTS.admin])("is not for %s", async (email) => {
    await signInAs(email);

    await expectApiError(savePaymentMethod(TEST_CARD), "UNAUTHORIZED");
  });
});

describe("renewal", () => {
  it("says when the plan renews and what it will cost", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const overview = await getBillingOverview();

    expect(overview.nextCharge).toEqual({
      date: overview.subscription.currentPeriodEnd,
      amount: PRO_PRICE,
    });

    await signInAs(ACCOUNTS.otherClientAdmin);
    expect((await getBillingOverview()).nextCharge).toBeNull();
  });

  it("charges the card on file when the month is over", async () => {
    await startNextMonth();
    await signInAs(ACCOUNTS.clientAdmin);

    const overview = await getBillingOverview();

    expect(overview.subscription).toMatchObject({ planId: "pro", status: "active" });
    expect(new Date(overview.subscription.currentPeriodStart).getMonth()).toBe(3);
    expect(overview.invoices).toHaveLength(2);
    expect(overview.invoices[0]).toMatchObject({ amount: PRO_PRICE, last4: "4242" });
  });

  it("charges once, however often billing is read", async () => {
    await startNextMonth();
    await signInAs(ACCOUNTS.clientAdmin);

    await getBillingOverview();
    await getEntitlements();

    expect((await getBillingOverview()).invoices).toHaveLength(2);
  });

  it("moves a free plan to the new month without an invoice", async () => {
    await startNextMonth();
    await signInAs(ACCOUNTS.otherClientAdmin);

    const overview = await getBillingOverview();

    expect(new Date(overview.subscription.currentPeriodStart).getMonth()).toBe(3);
    expect(overview.invoices).toHaveLength(0);
  });

  it("is past due when the card is declined, and keeps the plan for the grace period", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    await savePaymentMethod(DECLINED_CARD);
    await startNextMonth();
    await signInAs(ACCOUNTS.clientAdmin);

    const overview = await getBillingOverview();

    expect(overview.subscription).toMatchObject({ planId: "pro", status: "past_due" });
    expect(overview.invoices).toHaveLength(1);
    expect((await getEntitlements()).capabilities).toContain("analytics");
  });

  it("is paid as soon as a working card is saved", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    await savePaymentMethod(DECLINED_CARD);
    await startNextMonth();
    await signInAs(ACCOUNTS.clientAdmin);
    await getBillingOverview();

    const overview = await savePaymentMethod(TEST_CARD);

    expect(overview.subscription).toMatchObject({
      planId: "pro",
      status: "active",
      pastDueSince: null,
    });
    expect(overview.invoices).toHaveLength(2);
  });

  it("falls back to the free plan when the grace period ends unpaid", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    await savePaymentMethod(DECLINED_CARD);
    await startNextMonth();
    await signInAs(ACCOUNTS.clientAdmin);
    await getBillingOverview();
    advanceTime((PAST_DUE_GRACE_DAYS + 1) * DAY_MS);
    await signInAs(ACCOUNTS.clientAdmin);

    const overview = await getBillingOverview();

    expect(overview.subscription).toMatchObject({ planId: "starter", status: "active" });
    expect(overview.invoices).toHaveLength(1);
    expect((await getEntitlements()).capabilities).toEqual([]);
  });
});

describe("the subscription report", () => {
  it("lists every lab with its plan and the recurring revenue", async () => {
    await signInAs(ACCOUNTS.admin);

    const report = await getSubscriptionReport();

    expect(report.labs).toHaveLength(5);
    expect(report.monthlyRecurringRevenue).toBe(2 * PRO_PRICE);
    expect(report.labs.find((lab) => lab.labName === "Smile Dental Clinic")).toMatchObject({
      labType: "clientAdmin",
      plan: { id: "pro" },
      status: "active",
      seatsUsed: 1,
      totalPaid: PRO_PRICE,
    });
    expect(report.invoices).toHaveLength(2);
    expect(report.invoices[0].labName).toBeTruthy();
  });

  it("follows a plan change", async () => {
    await signInAs(ACCOUNTS.otherClientAdmin);
    await changePlan({ planId: "enterprise", card: TEST_CARD });
    await signInAs(ACCOUNTS.admin);

    const report = await getSubscriptionReport();

    expect(report.monthlyRecurringRevenue).toBe(2 * PRO_PRICE + 19_900);
    expect(report.invoices).toHaveLength(3);
  });

  it.each([ACCOUNTS.employee, ACCOUNTS.clientAdmin, ACCOUNTS.serviceAdmin])(
    "is not for %s",
    async (email) => {
      await signInAs(email);

      await expectApiError(getSubscriptionReport(), "UNAUTHORIZED");
    }
  );
});

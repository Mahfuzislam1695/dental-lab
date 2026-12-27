import { endOfMonth, startOfMonth } from "date-fns";
import { describe, expect, it } from "vitest";

import { createEmployee, listEmployees } from "@/features/users/api";
import { DECLINED_CARD_NUMBER, TEST_CARD } from "@/lib/payment";
import { ACCOUNTS, expectApiError, signInAs } from "@/test/helpers";

import { changePlan, getBillingOverview } from "./api";

const PRO_PRICE = 4_900;
const ENTERPRISE_PRICE = 19_900;
const DECLINED_CARD = { ...TEST_CARD, number: DECLINED_CARD_NUMBER };

const nowIso = (): string => new Date().toISOString();

/** Adds employees to the signed-in lab until it has `total` of them. */
async function growTeamTo(total: number): Promise<void> {
  for (let seat = (await listEmployees()).length; seat < total; seat++) {
    await createEmployee({
      firstName: `Employee ${seat}`,
      emailAddress: `employee.${seat}@example.com`,
      contactNumber: "5550001111",
      userRole: "clientEmployee",
    });
  }
}

describe("getBillingOverview", () => {
  it("reports plan and usage of the lab on the Pro plan", async () => {
    const lab = await signInAs(ACCOUNTS.clientAdmin);

    const overview = await getBillingOverview();

    expect(overview.subscription.labId).toBe(lab._id);
    expect(overview.plan).toMatchObject({ id: "pro", monthlyPrice: PRO_PRICE, seats: 10 });
    // One seeded employee; two of the seeded orders fall in March 2026.
    expect(overview.seatsUsed).toBe(1);
    expect(overview.ordersThisMonth).toBe(2);
  });

  it("lists the lab's invoices", async () => {
    const lab = await signInAs(ACCOUNTS.clientAdmin);

    const { invoices } = await getBillingOverview();

    expect(invoices).toEqual([
      expect.objectContaining({
        labId: lab._id,
        planId: "pro",
        amount: PRO_PRICE,
        currency: "USD",
        last4: "4242",
      }),
    ]);
  });

  it("reports a lab on the free plan without invoices", async () => {
    await signInAs(ACCOUNTS.otherClientAdmin);

    const overview = await getBillingOverview();

    expect(overview.plan).toMatchObject({ id: "starter", monthlyPrice: 0, seats: 2 });
    expect(overview.seatsUsed).toBe(0);
    expect(overview.ordersThisMonth).toBe(0);
    expect(overview.invoices).toEqual([]);
  });

  it("covers the current calendar month", async () => {
    await signInAs(ACCOUNTS.clientAdmin);

    const { subscription } = await getBillingOverview();

    expect(new Date(subscription.currentPeriodStart).getMonth()).toBe(new Date().getMonth());
    expect(new Date(subscription.currentPeriodEnd).getMonth()).toBe(new Date().getMonth());
    expect(subscription.currentPeriodStart < nowIso()).toBe(true);
    expect(subscription.currentPeriodEnd > nowIso()).toBe(true);
  });

  it("counts an employee that is added", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    await growTeamTo(3);

    expect((await getBillingOverview()).seatsUsed).toBe(3);
  });

  it("is available to service labs too", async () => {
    await signInAs(ACCOUNTS.serviceAdmin);

    const overview = await getBillingOverview();

    expect(overview.plan.id).toBe("pro");
    expect(overview.seatsUsed).toBe(1);
    expect(overview.ordersThisMonth).toBe(0);
  });

  it.each([ACCOUNTS.admin, ACCOUNTS.employee, ACCOUNTS.clientEmployee, ACCOUNTS.serviceEmployee])(
    "is closed to %s, who is not a lab account",
    async (email) => {
      await signInAs(email);

      await expectApiError(getBillingOverview(), "UNAUTHORIZED");
    }
  );

  it("needs a session", async () => {
    await expectApiError(getBillingOverview(), "UNAUTHORIZED");
  });
});

describe("changePlan to a paid plan", () => {
  it("moves the lab to the plan", async () => {
    await signInAs(ACCOUNTS.otherClientAdmin);

    const overview = await changePlan({ planId: "pro", card: TEST_CARD });

    expect(overview.plan.id).toBe("pro");
    expect(overview.subscription.planId).toBe("pro");
    expect((await getBillingOverview()).plan.id).toBe("pro");
  });

  it("creates an invoice for the plan's monthly price", async () => {
    const lab = await signInAs(ACCOUNTS.otherClientAdmin);

    const { invoices } = await changePlan({ planId: "pro", card: TEST_CARD });

    expect(invoices).toEqual([
      expect.objectContaining({
        labId: lab._id,
        planId: "pro",
        amount: PRO_PRICE,
        currency: "USD",
        last4: "4242",
        createdAt: nowIso(),
        periodStart: startOfMonth(new Date()).toISOString(),
        periodEnd: endOfMonth(new Date()).toISOString(),
      }),
    ]);
  });

  it("numbers invoices consecutively", async () => {
    await signInAs(ACCOUNTS.otherClientAdmin);
    const first = await changePlan({ planId: "pro", card: TEST_CARD });
    const second = await changePlan({ planId: "enterprise", card: TEST_CARD });

    expect(second.invoices).toHaveLength(2);
    expect(second.invoices.map((invoice) => invoice.amount).sort((a, b) => a - b)).toEqual([
      PRO_PRICE,
      ENTERPRISE_PRICE,
    ]);
    const numbers = second.invoices.map((invoice) => invoice.invoiceNo).sort((a, b) => a - b);
    expect(numbers).toEqual([first.invoices[0].invoiceNo, first.invoices[0].invoiceNo + 1]);
  });

  it("raises the limits at once", async () => {
    await signInAs(ACCOUNTS.otherClientAdmin);
    await growTeamTo(2);
    await expectApiError(growTeamTo(3), "PLAN_LIMIT");

    await changePlan({ planId: "pro", card: TEST_CARD });
    await growTeamTo(3);

    expect((await getBillingOverview()).seatsUsed).toBe(3);
  });

  it("changes nothing when the card is declined", async () => {
    await signInAs(ACCOUNTS.otherClientAdmin);
    const before = await getBillingOverview();

    await expectApiError(changePlan({ planId: "pro", card: DECLINED_CARD }), "CARD_DECLINED");

    expect(await getBillingOverview()).toEqual(before);
  });

  it("changes nothing when the card is invalid", async () => {
    await signInAs(ACCOUNTS.otherClientAdmin);
    const before = await getBillingOverview();

    await expect(
      changePlan({ planId: "pro", card: { ...TEST_CARD, expiry: "01/20" } })
    ).rejects.toThrow("Your card's expiration date is in the past.");

    expect(await getBillingOverview()).toEqual(before);
  });

  it("needs a card", async () => {
    await signInAs(ACCOUNTS.otherClientAdmin);
    const before = await getBillingOverview();

    await expectApiError(changePlan({ planId: "pro" }), "VALIDATION");

    expect(await getBillingOverview()).toEqual(before);
  });

  it("refuses the plan the lab is already on", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const before = await getBillingOverview();

    await expectApiError(changePlan({ planId: "pro", card: TEST_CARD }), "VALIDATION");

    expect(await getBillingOverview()).toEqual(before);
  });

  it.each([ACCOUNTS.admin, ACCOUNTS.clientEmployee, ACCOUNTS.serviceEmployee])(
    "is closed to %s",
    async (email) => {
      await signInAs(email);

      await expectApiError(changePlan({ planId: "enterprise", card: TEST_CARD }), "UNAUTHORIZED");
    }
  );
});

describe("changePlan to a smaller plan", () => {
  it("is refused while the lab has more employees than the plan allows", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    await growTeamTo(3);
    const before = await getBillingOverview();

    await expectApiError(changePlan({ planId: "starter" }), "PLAN_LIMIT");

    expect(await getBillingOverview()).toEqual(before);
    expect(before.plan.id).toBe("pro");
  });

  it("is allowed when the team just fits the plan", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    await growTeamTo(2);

    const overview = await changePlan({ planId: "starter" });

    expect(overview.plan.id).toBe("starter");
    expect(overview.seatsUsed).toBe(2);
  });

  it("to the free plan needs no card and creates no invoice", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const before = await getBillingOverview();

    const overview = await changePlan({ planId: "starter" });

    expect(overview.plan.id).toBe("starter");
    expect(overview.invoices).toEqual(before.invoices);
  });

  it("applies the smaller limits at once", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    await growTeamTo(2);
    await changePlan({ planId: "starter" });

    await expectApiError(growTeamTo(3), "PLAN_LIMIT");
  });

  it("from Enterprise to Pro is refused for a team of more than ten", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    await changePlan({ planId: "enterprise", card: TEST_CARD });
    await growTeamTo(11);

    await expectApiError(changePlan({ planId: "pro", card: TEST_CARD }), "PLAN_LIMIT");
    expect((await getBillingOverview()).plan.id).toBe("enterprise");
  });
});

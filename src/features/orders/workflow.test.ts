import { describe, expect, it } from "vitest";

import { listLabs, updateLab } from "@/features/labs/api";
import { listNotifications } from "@/features/notifications/api";
import { getBillingOverview } from "@/features/billing/api";
import { saveSettings } from "@/features/settings/api";
import { advanceTime, DAY_MS } from "@/test/clock";
import { ACCOUNTS, expectApiError, findSeedOrder, signInAs } from "@/test/helpers";
import type { Order, OrderStatus } from "@/types/order";

import {
  cancelOrder,
  getOrder,
  getRemakeInfo,
  listOrderEvents,
  listOrders,
  reassignOrder,
  requestRemake,
  updateOrderRequest,
  updateOrderStatus,
} from "./api";
import { getEarliestDueDate } from "./due-date";

const REASON = "The crown does not fit the preparation";

/**
 * A seeded order with this status between the first client lab and the first
 * service lab. Leaves the platform admin signed in.
 */
async function pickOrder(
  status: OrderStatus,
  alsoMatches: (order: Order) => boolean = () => true
): Promise<Order> {
  const client = await signInAs(ACCOUNTS.clientAdmin);
  const service = await signInAs(ACCOUNTS.serviceAdmin);
  return findSeedOrder(
    (order) =>
      order.status === status &&
      order.labId === client._id &&
      order.serviceId === service._id &&
      alsoMatches(order)
  );
}

/**
 * An order the client lab has just accepted, so a remake can still be
 * requested for it. Leaves the platform admin signed in.
 */
async function pickRemakeable(): Promise<Order> {
  const delivered = await pickOrder("DELIVERED");
  await signInAs(ACCOUNTS.clientAdmin);
  await updateOrderStatus(delivered.orderId, { status: "COMPLETED" });
  await signInAs(ACCOUNTS.admin);
  return getOrder(delivered.orderId);
}

/** The other seeded service lab, read as the platform admin (who stays signed in). */
async function otherServiceLabId(): Promise<string> {
  const other = await signInAs(ACCOUNTS.otherServiceAdmin);
  await signInAs(ACCOUNTS.admin);
  return other._id;
}

describe("a client lab cancelling its own order", () => {
  it.each([ACCOUNTS.clientAdmin, ACCOUNTS.clientEmployee])(
    "is allowed for %s before the lab has started",
    async (email) => {
      const order = await pickOrder("ASSIGNED");
      await signInAs(email);

      const cancelled = await cancelOrder(order.orderId, { reason: "Ordered twice" });

      expect(cancelled.status).toBe("CANCELLED");
      expect(cancelled.paymentInfo.refundedAt).toBe(new Date().toISOString());
    }
  );

  it.each(["IN PROCESS", "PENDING", "DELIVERED", "COMPLETED"] as const)(
    "is refused once the order is %s",
    async (status) => {
      const order = await pickOrder(status);
      await signInAs(ACCOUNTS.clientAdmin);

      await expectApiError(
        cancelOrder(order.orderId, { reason: "Ordered twice" }),
        "INVALID_TRANSITION"
      );
    }
  );

  it("is refused for the order of another lab", async () => {
    const order = await pickOrder("ASSIGNED");
    await signInAs(ACCOUNTS.otherClientAdmin);

    await expectApiError(cancelOrder(order.orderId, { reason: "Ordered twice" }), "NOT_FOUND");
  });
});

describe("changing the request before work starts", () => {
  const changes = (order: Order) => ({
    prescriptionComments: "Please match the neighbouring teeth.",
    dueDate: order.dueDate,
    shippingMethod: "pickup" as const,
    files: order.files,
  });

  it("updates comments and shipping method and logs the change", async () => {
    const order = await pickOrder("ASSIGNED");
    await signInAs(ACCOUNTS.clientAdmin);

    const updated = await updateOrderRequest(order.orderId, changes(order));

    expect(updated.prescriptionComments).toBe("Please match the neighbouring teeth.");
    expect(updated.shipping.method).toBe("pickup");
    expect(updated.serviceDetails).toEqual(order.serviceDetails);
    expect((await listOrderEvents(order.orderId)).at(-1)?.type).toBe("details_updated");
  });

  it("accepts a later due date and refuses one the lab cannot meet", async () => {
    const order = await pickOrder("ASSIGNED");
    await signInAs(ACCOUNTS.clientAdmin);
    const later = getEarliestDueDate(30, new Date());

    await expectApiError(
      updateOrderRequest(order.orderId, { ...changes(order), dueDate: "2026-03-11" }),
      "VALIDATION"
    );
    expect(
      (await updateOrderRequest(order.orderId, { ...changes(order), dueDate: later })).dueDate
    ).toBe(later);
  });

  it("is refused once the lab has started", async () => {
    const order = await pickOrder("IN PROCESS");
    await signInAs(ACCOUNTS.clientAdmin);

    await expectApiError(updateOrderRequest(order.orderId, changes(order)), "INVALID_TRANSITION");
  });

  it("is not for service labs", async () => {
    const order = await pickOrder("ASSIGNED");
    await signInAs(ACCOUNTS.serviceAdmin);

    await expectApiError(updateOrderRequest(order.orderId, changes(order)), "UNAUTHORIZED");
  });
});

describe("reassigning an order", () => {
  it("moves the order to the other lab and starts it again as assigned", async () => {
    const order = await pickOrder("IN PROCESS");
    const target = await otherServiceLabId();

    const moved = await reassignOrder(order.orderId, { serviceLabId: target });

    expect(moved).toMatchObject({ serviceId: target, status: "ASSIGNED", deliveredAt: null });
    await signInAs(ACCOUNTS.otherServiceAdmin);
    expect((await getOrder(order.orderId)).status).toBe("ASSIGNED");
    await signInAs(ACCOUNTS.serviceAdmin);
    await expectApiError(getOrder(order.orderId), "NOT_FOUND");
  });

  it("tells the new lab and frees the old lab's capacity", async () => {
    const order = await pickOrder("ASSIGNED");
    const target = await otherServiceLabId();
    const before = await listLabs();

    await reassignOrder(order.orderId, { serviceLabId: target });

    const after = await listLabs();
    const free = (labs: typeof before, id: string) =>
      labs.find((lab) => lab._id === id)?.availableCapacity ?? 0;
    expect(free(after, order.serviceId)).toBe(free(before, order.serviceId) + 1);
    expect(free(after, target)).toBe(free(before, target) - 1);

    await signInAs(ACCOUNTS.otherServiceAdmin);
    expect((await listNotifications()).map((notification) => notification.title)).toContain(
      `Order #${order.orderId} was reassigned`
    );
  });

  it("names the labs in the activity log for platform staff only", async () => {
    const order = await pickOrder("ASSIGNED");
    const target = await otherServiceLabId();
    await reassignOrder(order.orderId, { serviceLabId: target });

    expect((await listOrderEvents(order.orderId)).at(-1)).toMatchObject({
      type: "reassigned",
      note: "Precision Dental Lab → Crown Masters Lab",
    });
    await signInAs(ACCOUNTS.clientAdmin);
    const seenByClient = (await listOrderEvents(order.orderId)).at(-1);
    expect(seenByClient?.type).toBe("reassigned");
    expect(seenByClient?.note).toBeUndefined();
  });

  it("refuses the same lab, a lab without room, a client lab and a finished order", async () => {
    const order = await pickOrder("ASSIGNED");
    const target = await otherServiceLabId();
    const client = await signInAs(ACCOUNTS.clientAdmin);
    await signInAs(ACCOUNTS.admin);

    await expectApiError(
      reassignOrder(order.orderId, { serviceLabId: order.serviceId }),
      "VALIDATION"
    );
    await expectApiError(reassignOrder(order.orderId, { serviceLabId: client._id }), "VALIDATION");

    const lab = (await listLabs()).find((candidate) => candidate._id === target);
    if (!lab) throw new Error("The other service lab is missing");
    await updateLab(target, {
      firstName: lab.firstName,
      emailAddress: lab.emailAddress,
      contactNumber: lab.contactNumber,
      userRole: "serviceAdmin",
      status: "ACTIVE",
      labCapacity: "0",
      country: lab.country ?? "",
      stateName: lab.stateName ?? "",
      city: lab.city ?? "",
      zipCode: lab.zipCode ?? "",
    });
    await expectApiError(reassignOrder(order.orderId, { serviceLabId: target }), "NO_CAPACITY");

    const finished = await pickOrder("COMPLETED");
    await expectApiError(
      reassignOrder(finished.orderId, { serviceLabId: target }),
      "INVALID_TRANSITION"
    );
  });

  it.each([ACCOUNTS.clientAdmin, ACCOUNTS.serviceAdmin])("is not for %s", async (email) => {
    const order = await pickOrder("ASSIGNED");
    const target = await otherServiceLabId();
    await signInAs(email);

    await expectApiError(reassignOrder(order.orderId, { serviceLabId: target }), "UNAUTHORIZED");
  });
});

describe("requesting a remake", () => {
  it("creates a free order for the same work, linked to the original", async () => {
    const original = await pickRemakeable();
    await signInAs(ACCOUNTS.clientAdmin);
    const total = (await listOrders()).length;

    const remake = await requestRemake(original.orderId, { reason: REASON });

    expect(remake).toMatchObject({
      status: "ASSIGNED",
      remakeOf: original.orderId,
      remakeReason: REASON,
      labId: original.labId,
      serviceId: original.serviceId,
      patientId: original.patientId,
      priority: "standard",
      completedAt: null,
      payout: { status: "unpaid", paidAt: null },
    });
    expect(remake.orderId).not.toBe(original.orderId);
    expect(remake.paymentInfo).toMatchObject({ amount: 0, subtotal: 0, rushFee: 0, last4: "" });
    expect(remake.serviceDetails.map((service) => service.teethName)).toEqual(
      original.serviceDetails.map((service) => service.teethName)
    );
    expect(remake.serviceDetails.every((service) => service.unitPrice === 0)).toBe(true);
    expect(await listOrders()).toHaveLength(total + 1);
  });

  it("is logged on both orders and announced to the service lab", async () => {
    const original = await pickRemakeable();
    await signInAs(ACCOUNTS.clientAdmin);
    const remake = await requestRemake(original.orderId, { reason: REASON });

    expect((await listOrderEvents(original.orderId)).at(-1)).toMatchObject({
      type: "remake_created",
      note: `Remade as #${remake.orderId}`,
    });
    expect((await listOrderEvents(remake.orderId)).at(0)).toMatchObject({
      type: "created",
      note: `Remake of #${original.orderId}`,
    });
    await signInAs(ACCOUNTS.serviceAdmin);
    expect((await listNotifications()).map((notification) => notification.title)).toContain(
      `Remake order #${remake.orderId}`
    );
  });

  it("does not count towards the plan's orders of the month", async () => {
    const original = await pickRemakeable();
    await signInAs(ACCOUNTS.clientAdmin);
    const before = (await getBillingOverview()).ordersThisMonth;

    await requestRemake(original.orderId, { reason: REASON });

    expect((await getBillingOverview()).ordersThisMonth).toBe(before);
  });

  it("can be requested once, and not for a remake itself", async () => {
    const original = await pickRemakeable();
    await signInAs(ACCOUNTS.clientAdmin);
    const remake = await requestRemake(original.orderId, { reason: REASON });

    await expectApiError(requestRemake(original.orderId, { reason: REASON }), "INVALID_TRANSITION");
    await expectApiError(requestRemake(remake.orderId, { reason: REASON }), "INVALID_TRANSITION");
    expect(await getRemakeInfo(original.orderId)).toMatchObject({
      canRequest: false,
      remakeOrderId: remake.orderId,
    });
  });

  it("can be requested again when the first remake was cancelled", async () => {
    const original = await pickRemakeable();
    await signInAs(ACCOUNTS.clientAdmin);
    const remake = await requestRemake(original.orderId, { reason: REASON });
    const cancelled = await cancelOrder(remake.orderId, { reason: "Not needed after all" });

    expect(cancelled.paymentInfo.refundId).toBeNull();
    expect((await getRemakeInfo(original.orderId)).canRequest).toBe(true);
  });

  it("is open for the remake period after completion only", async () => {
    const original = await pickRemakeable();
    if (!original.completedAt) throw new Error("A completed order has no completion time");
    await signInAs(ACCOUNTS.clientAdmin);

    const info = await getRemakeInfo(original.orderId);
    expect(info.canRequest).toBe(true);
    expect(info.deadline).toBe(
      new Date(new Date(original.completedAt).getTime() + 30 * DAY_MS).toISOString()
    );

    advanceTime(31 * DAY_MS);
    await signInAs(ACCOUNTS.clientAdmin);
    expect((await getRemakeInfo(original.orderId)).canRequest).toBe(false);
    await expectApiError(requestRemake(original.orderId, { reason: REASON }), "INVALID_TRANSITION");
  });

  it("is switched off by a remake period of zero days", async () => {
    const original = await pickRemakeable();
    await saveSettings({
      autoCompleteHours: "72",
      rushFeePercent: "25",
      remakeWindowDays: "0",
      currency: "USD",
    });
    await signInAs(ACCOUNTS.clientAdmin);

    expect(await getRemakeInfo(original.orderId)).toMatchObject({
      canRequest: false,
      deadline: null,
    });
    await expectApiError(requestRemake(original.orderId, { reason: REASON }), "INVALID_TRANSITION");
  });

  it("is refused for an open order, for service labs and for another lab", async () => {
    const completed = await pickRemakeable();
    const open = await pickOrder("IN PROCESS");

    await signInAs(ACCOUNTS.clientAdmin);
    await expectApiError(requestRemake(open.orderId, { reason: REASON }), "INVALID_TRANSITION");
    await signInAs(ACCOUNTS.serviceAdmin);
    await expectApiError(requestRemake(completed.orderId, { reason: REASON }), "UNAUTHORIZED");
    expect((await getRemakeInfo(completed.orderId)).canRequest).toBe(false);
    await signInAs(ACCOUNTS.otherClientAdmin);
    await expectApiError(requestRemake(completed.orderId, { reason: REASON }), "NOT_FOUND");
  });

  it("needs a reason", async () => {
    const original = await pickRemakeable();
    await signInAs(ACCOUNTS.clientAdmin);

    await expect(requestRemake(original.orderId, { reason: "bad" })).rejects.toThrow(
      "Please describe the problem in at least 10 characters"
    );
  });
});

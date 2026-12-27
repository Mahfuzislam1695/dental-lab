import { describe, expect, it, vi } from "vitest";

import { listLabs } from "@/features/labs/api";
import { listNotifications } from "@/features/notifications/api";
import { sendMessage } from "@/features/order-details/api";
import { getSettings, saveSettings } from "@/features/settings/api";
import { advanceTime, HOUR_MS } from "@/test/clock";
import { ACCOUNTS, expectApiError, findSeedOrder, listAllOrders, signInAs } from "@/test/helpers";
import type { Notification } from "@/types/notification";
import type { Order, OrderStatus } from "@/types/order";

import {
  cancelOrder,
  getOrder,
  listOrderEvents,
  listOrders,
  listPayoutOrders,
  setPayoutStatus,
  updateOrderStatus,
} from "./api";

const SEEDED_ORDERS = 27;
const CLIENT_ACCOUNTS = [ACCOUNTS.clientAdmin, ACCOUNTS.clientEmployee];
const SERVICE_ACCOUNTS = [ACCOUNTS.serviceAdmin, ACCOUNTS.serviceEmployee];
const COURIER = { carrier: "FedEx", trackingNumber: "TRK-123" };

/** The current (frozen) time as the data layer stamps it. */
const nowIso = (): string => new Date().toISOString();

/**
 * A seeded order with this status that the first client lab placed and the
 * first service lab works on, so all six demo roles can reach it. Leaves the
 * platform admin signed in.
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

/** What the platform admin, who sees everything unredacted, reads for an order. */
async function readAsAdmin(orderId: number): Promise<Order> {
  await signInAs(ACCOUNTS.admin);
  return getOrder(orderId);
}

/** The notifications with this title that an account received about an order. */
async function notificationsFor(
  emailAddress: string,
  orderId: number,
  title: string
): Promise<Notification[]> {
  await signInAs(emailAddress);
  return (await listNotifications()).filter(
    (notification) => notification.orderId === orderId && notification.title === title
  );
}

describe("order visibility", () => {
  it.each([ACCOUNTS.admin, ACCOUNTS.employee])("shows %s every order", async (emailAddress) => {
    await signInAs(emailAddress);
    const orders = await listOrders();

    expect(orders).toHaveLength(SEEDED_ORDERS);
    expect(new Set(orders.map((order) => order.labId)).size).toBe(2);
    expect(new Set(orders.map((order) => order.serviceId)).size).toBe(2);
  });

  it("shows a client lab only the orders it placed", async () => {
    const all = await listAllOrders();
    const lab = await signInAs(ACCOUNTS.clientAdmin);
    const orders = await listOrders();

    expect(orders.length).toBeGreaterThan(0);
    expect(orders.length).toBeLessThan(all.length);
    expect(orders.every((order) => order.labId === lab._id)).toBe(true);
    expect(orders).toHaveLength(all.filter((order) => order.labId === lab._id).length);
  });

  it("shows a client lab employee the orders of their lab", async () => {
    const lab = await signInAs(ACCOUNTS.clientAdmin);
    const labOrders = await listOrders();
    const employee = await signInAs(ACCOUNTS.clientEmployee);
    const orders = await listOrders();

    expect(employee.createId).toBe(lab._id);
    expect(orders.map((order) => order.orderId)).toEqual(labOrders.map((order) => order.orderId));
  });

  it("shows a service lab only the orders assigned to it", async () => {
    const all = await listAllOrders();
    const lab = await signInAs(ACCOUNTS.serviceAdmin);
    const orders = await listOrders();

    expect(orders.length).toBeGreaterThan(0);
    expect(orders.length).toBeLessThan(all.length);
    expect(orders.every((order) => order.serviceId === lab._id)).toBe(true);
    expect(orders).toHaveLength(all.filter((order) => order.serviceId === lab._id).length);
  });

  it("shows a service lab employee the orders of their lab", async () => {
    await signInAs(ACCOUNTS.serviceAdmin);
    const labOrders = await listOrders();
    await signInAs(ACCOUNTS.serviceEmployee);
    const orders = await listOrders();

    expect(orders.map((order) => order.orderId)).toEqual(labOrders.map((order) => order.orderId));
  });

  it("answers NOT_FOUND for an order of another client lab", async () => {
    const mine = await signInAs(ACCOUNTS.clientAdmin);
    const foreign = await findSeedOrder((order) => order.labId !== mine._id);
    await signInAs(ACCOUNTS.clientAdmin);

    await expectApiError(getOrder(foreign.orderId), "NOT_FOUND");
    await expectApiError(listOrderEvents(foreign.orderId), "NOT_FOUND");
    await expectApiError(updateOrderStatus(foreign.orderId, { status: "COMPLETED" }), "NOT_FOUND");
  });

  it("answers NOT_FOUND for an order assigned to another service lab", async () => {
    const mine = await signInAs(ACCOUNTS.serviceAdmin);
    const foreign = await findSeedOrder((order) => order.serviceId !== mine._id);
    await signInAs(ACCOUNTS.serviceAdmin);

    await expectApiError(getOrder(foreign.orderId), "NOT_FOUND");
    await expectApiError(listOrderEvents(foreign.orderId), "NOT_FOUND");
    await expectApiError(updateOrderStatus(foreign.orderId, { status: "IN PROCESS" }), "NOT_FOUND");
  });

  it("answers NOT_FOUND for an order number that does not exist", async () => {
    await signInAs(ACCOUNTS.admin);

    await expectApiError(getOrder(999_999), "NOT_FOUND");
  });

  it("refuses every request without a session", async () => {
    await expectApiError(listOrders(), "UNAUTHORIZED");
    await expectApiError(getOrder(1001), "UNAUTHORIZED");
    await expectApiError(listOrderEvents(1001), "UNAUTHORIZED");
    await expectApiError(updateOrderStatus(1001, { status: "IN PROCESS" }), "UNAUTHORIZED");
    await expectApiError(cancelOrder(1001, { reason: "No session" }), "UNAUTHORIZED");
    await expectApiError(setPayoutStatus(1001, "paid"), "UNAUTHORIZED");
  });
});

describe("what service labs may read", () => {
  /** Asserts that nothing about the patient, the dentist or the money is left on an order. */
  function expectRedacted(order: Order): void {
    expect(order.patientId).toBe("");
    expect(order.dentistId).toBe("");
    expect(order.prescriptionDetails).toEqual({
      doctorName: "",
      patientFirstName: "",
      patientLastName: "",
    });
    expect(order.paymentInfo).toMatchObject({
      subtotal: 0,
      rushFee: 0,
      amount: 0,
      email: "",
      last4: "",
      transactionId: "",
      refundId: null,
    });
    expect(order.serviceDetails.map((service) => service.unitPrice)).toEqual(
      order.serviceDetails.map(() => 0)
    );
  }

  it.each(SERVICE_ACCOUNTS)("lists orders for %s without patient or amounts", async (email) => {
    await signInAs(email);
    const orders = await listOrders();

    expect(orders.length).toBeGreaterThan(0);
    orders.forEach(expectRedacted);
  });

  it.each(SERVICE_ACCOUNTS)(
    "returns a single order to %s without patient or amounts",
    async (email) => {
      const order = await pickOrder("IN PROCESS");
      await signInAs(email);

      expectRedacted(await getOrder(order.orderId));
    }
  );

  it("returns the changed order without patient or amounts", async () => {
    const order = await pickOrder("ASSIGNED");
    await signInAs(ACCOUNTS.serviceAdmin);

    expectRedacted(await updateOrderStatus(order.orderId, { status: "IN PROCESS" }));
  });

  it("still tells the service lab what to make and by when", async () => {
    const stored = await pickOrder("IN PROCESS");
    await signInAs(ACCOUNTS.serviceAdmin);
    const order = await getOrder(stored.orderId);

    expect(order.dueDate).toBe(stored.dueDate);
    expect(order.priority).toBe(stored.priority);
    expect(order.shipping).toEqual(stored.shipping);
    expect(order.serviceDetails.map((service) => [service.teethName, service.productName])).toEqual(
      stored.serviceDetails.map((service) => [service.teethName, service.productName])
    );
  });

  it("does not change what is stored", async () => {
    const before = await pickOrder("IN PROCESS");
    await signInAs(ACCOUNTS.serviceAdmin);
    await getOrder(before.orderId);
    await listOrders();

    expect(await readAsAdmin(before.orderId)).toEqual(before);
  });

  it.each(CLIENT_ACCOUNTS)("shows %s the patient, the dentist and the amounts", async (email) => {
    const stored = await pickOrder("IN PROCESS");
    await signInAs(email);
    const order = await getOrder(stored.orderId);

    expect(order).toEqual(stored);
    expect(order.patientId).not.toBe("");
    expect(order.prescriptionDetails.patientLastName).not.toBe("");
    expect(order.prescriptionDetails.doctorName).not.toBe("");
    expect(order.paymentInfo.amount).toBeGreaterThan(0);
  });
});

describe("status changes by the service lab", () => {
  it("starts an assigned order", async () => {
    const order = await pickOrder("ASSIGNED");
    await signInAs(ACCOUNTS.serviceAdmin);
    advanceTime(HOUR_MS);

    const updated = await updateOrderStatus(order.orderId, { status: "IN PROCESS" });

    expect(updated.status).toBe("IN PROCESS");
    expect(updated.updatedAt).toBe(nowIso());
    expect((await getOrder(order.orderId)).status).toBe("IN PROCESS");
  });

  it("lets a service lab employee start an order too", async () => {
    const order = await pickOrder("ASSIGNED");
    await signInAs(ACCOUNTS.serviceEmployee);

    const updated = await updateOrderStatus(order.orderId, { status: "IN PROCESS" });

    expect(updated.status).toBe("IN PROCESS");
  });

  it("writes the change to the order's activity log", async () => {
    const order = await pickOrder("ASSIGNED");
    const service = await signInAs(ACCOUNTS.serviceAdmin);
    const before = await listOrderEvents(order.orderId);

    await updateOrderStatus(order.orderId, { status: "IN PROCESS" });
    const events = await listOrderEvents(order.orderId);

    expect(events).toHaveLength(before.length + 1);
    expect(events[0].type).toBe("created");
    expect(events.at(-1)).toMatchObject({
      orderId: order.orderId,
      type: "status_changed",
      actorId: service._id,
      actorRole: "serviceAdmin",
      fromStatus: "ASSIGNED",
      toStatus: "IN PROCESS",
      createdAt: nowIso(),
    });
  });

  it("notifies both labs and the platform, but not the person who made the change", async () => {
    const order = await pickOrder("ASSIGNED");
    await signInAs(ACCOUNTS.serviceAdmin);
    await updateOrderStatus(order.orderId, { status: "IN PROCESS" });
    const title = `Order #${order.orderId} is now IN PROCESS`;

    for (const recipient of [
      ACCOUNTS.clientAdmin,
      ACCOUNTS.clientEmployee,
      ACCOUNTS.serviceEmployee,
      ACCOUNTS.admin,
      ACCOUNTS.employee,
    ]) {
      const received = await notificationsFor(recipient, order.orderId, title);
      expect(received, recipient).toHaveLength(1);
      expect(received[0]).toMatchObject({ type: "status_changed", readAt: null });
    }
    for (const outsider of [
      ACCOUNTS.serviceAdmin,
      ACCOUNTS.otherClientAdmin,
      ACCOUNTS.otherServiceAdmin,
    ]) {
      expect(await notificationsFor(outsider, order.orderId, title), outsider).toHaveLength(0);
    }
  });

  it.each(["PENDING", "DELIVERED", "COMPLETED"] as const)(
    "cannot move an assigned order straight to %s",
    async (status) => {
      const order = await pickOrder("ASSIGNED");
      await signInAs(ACCOUNTS.serviceAdmin);
      const events = await listOrderEvents(order.orderId);

      await expectApiError(
        updateOrderStatus(order.orderId, { status, ...COURIER }),
        "INVALID_TRANSITION"
      );
      expect((await getOrder(order.orderId)).status).toBe("ASSIGNED");
      expect(await listOrderEvents(order.orderId)).toEqual(events);
    }
  );

  it("cannot hand over a started order before anybody wrote in the chat", async () => {
    const order = await pickOrder("ASSIGNED");
    await signInAs(ACCOUNTS.serviceAdmin);
    await updateOrderStatus(order.orderId, { status: "IN PROCESS" });

    await expectApiError(
      updateOrderStatus(order.orderId, { status: "PENDING" }),
      "INVALID_TRANSITION"
    );
    await expectApiError(
      updateOrderStatus(order.orderId, { status: "DELIVERED", ...COURIER }),
      "INVALID_TRANSITION"
    );
  });

  it("can set a started order to pending once it has asked its question in the chat", async () => {
    const order = await pickOrder("ASSIGNED");
    await signInAs(ACCOUNTS.serviceAdmin);
    await updateOrderStatus(order.orderId, { status: "IN PROCESS" });
    await sendMessage(order.orderId, { message: "Which shade should we use?" });

    const updated = await updateOrderStatus(order.orderId, { status: "PENDING" });

    expect(updated.status).toBe("PENDING");
  });

  it("cannot hand over while the platform wrote the last chat message", async () => {
    const order = await pickOrder("IN PROCESS");
    await signInAs(ACCOUNTS.admin);
    await sendMessage(order.orderId, { message: "Please wait for our check." });
    await signInAs(ACCOUNTS.serviceAdmin);

    await expectApiError(
      updateOrderStatus(order.orderId, { status: "PENDING" }),
      "INVALID_TRANSITION"
    );
    await expectApiError(
      updateOrderStatus(order.orderId, { status: "DELIVERED", ...COURIER }),
      "INVALID_TRANSITION"
    );
  });

  it("puts a pending order back in process after the client lab answered", async () => {
    const order = await pickOrder("PENDING");
    await signInAs(ACCOUNTS.serviceAdmin);

    const updated = await updateOrderStatus(order.orderId, { status: "IN PROCESS" });

    expect(updated.status).toBe("IN PROCESS");
  });

  it("cannot complete an order it delivered", async () => {
    const order = await pickOrder("DELIVERED");
    await signInAs(ACCOUNTS.serviceAdmin);

    await expectApiError(
      updateOrderStatus(order.orderId, { status: "COMPLETED" }),
      "INVALID_TRANSITION"
    );
    await expectApiError(
      updateOrderStatus(order.orderId, { status: "IN PROCESS" }),
      "INVALID_TRANSITION"
    );
  });
});

describe("delivery", () => {
  const isCourier = (order: Order): boolean => order.shipping.method === "courier";

  it.each([
    ["no carrier and no tracking number", {}],
    ["only a carrier", { carrier: "FedEx" }],
    ["only a tracking number", { trackingNumber: "TRK-123" }],
    ["blank values", { carrier: "  ", trackingNumber: "  " }],
  ])("refuses a courier delivery with %s", async (_case, shipping) => {
    const order = await pickOrder("IN PROCESS", isCourier);
    await signInAs(ACCOUNTS.serviceAdmin);

    await expectApiError(
      updateOrderStatus(order.orderId, { status: "DELIVERED", ...shipping }),
      "VALIDATION"
    );
    expect(await readAsAdmin(order.orderId)).toEqual(order);
  });

  it("delivers a courier order with carrier and tracking number", async () => {
    const order = await pickOrder("IN PROCESS", isCourier);
    await signInAs(ACCOUNTS.serviceAdmin);

    const updated = await updateOrderStatus(order.orderId, {
      status: "DELIVERED",
      carrier: " FedEx ",
      trackingNumber: " TRK-123 ",
    });

    expect(updated.status).toBe("DELIVERED");
    expect(updated.deliveredAt).toBe(nowIso());
    expect(updated.completedAt).toBeNull();
    expect(updated.shipping).toEqual({
      method: "courier",
      carrier: "FedEx",
      trackingNumber: "TRK-123",
      shippedAt: nowIso(),
    });
  });

  it("logs the shipment with carrier and tracking number, then the status change", async () => {
    const order = await pickOrder("IN PROCESS", isCourier);
    const service = await signInAs(ACCOUNTS.serviceAdmin);
    await updateOrderStatus(order.orderId, { status: "DELIVERED", ...COURIER });

    const events = await listOrderEvents(order.orderId);

    expect(events.at(-2)).toMatchObject({
      type: "shipped",
      actorId: service._id,
      note: "FedEx TRK-123",
    });
    expect(events.at(-1)).toMatchObject({
      type: "status_changed",
      fromStatus: "IN PROCESS",
      toStatus: "DELIVERED",
    });
  });

  it("needs no carrier for an order that is picked up or sent digitally", async () => {
    const order = await findSeedOrder(
      (candidate) => candidate.status === "IN PROCESS" && !isCourier(candidate)
    );

    const updated = await updateOrderStatus(order.orderId, { status: "DELIVERED" });

    expect(updated.status).toBe("DELIVERED");
    expect(updated.shipping).toMatchObject({
      carrier: "",
      trackingNumber: "",
      shippedAt: nowIso(),
    });
    const shipped = (await listOrderEvents(order.orderId)).find(
      (event) => event.type === "shipped"
    );
    expect(shipped).toBeDefined();
    expect(shipped?.note).toBeUndefined();
  });
});

describe("status changes by the client lab", () => {
  it.each(CLIENT_ACCOUNTS)(
    "lets %s accept a delivery, which completes the order",
    async (email) => {
      const order = await pickOrder("DELIVERED");
      await signInAs(email);

      const updated = await updateOrderStatus(order.orderId, { status: "COMPLETED" });

      expect(updated.status).toBe("COMPLETED");
      expect(updated.completedAt).toBe(nowIso());
      expect(updated.payout).toEqual({ status: "unpaid", paidAt: null });
    }
  );

  // updateOrderStatus clears deliveredAt on every move away from DELIVERED, acceptance included.
  it("keeps the delivery time on an order the client lab accepted", async () => {
    const order = await pickOrder("DELIVERED");
    await signInAs(ACCOUNTS.clientAdmin);

    const updated = await updateOrderStatus(order.orderId, { status: "COMPLETED" });

    expect(updated.deliveredAt).toBe(order.deliveredAt);
  });

  it("lets the client lab decline a delivery, which reopens the order", async () => {
    const order = await pickOrder("DELIVERED");
    await signInAs(ACCOUNTS.clientAdmin);

    const updated = await updateOrderStatus(order.orderId, { status: "IN PROCESS" });

    expect(updated.status).toBe("IN PROCESS");
    expect(updated.deliveredAt).toBeNull();
    expect(updated.completedAt).toBeNull();
  });

  it.each(["ASSIGNED", "IN PROCESS"] as const)(
    "cannot change the status of an order that is %s",
    async (status) => {
      const order = await pickOrder(status);
      await signInAs(ACCOUNTS.clientAdmin);

      for (const target of ["IN PROCESS", "PENDING", "DELIVERED", "COMPLETED"] as const) {
        await expectApiError(
          updateOrderStatus(order.orderId, { status: target, ...COURIER }),
          "INVALID_TRANSITION"
        );
      }
      expect(await readAsAdmin(order.orderId)).toEqual(order);
    }
  );

  it("cannot mark a pending order answered while the service lab wrote last", async () => {
    const order = await pickOrder("PENDING");
    await signInAs(ACCOUNTS.clientAdmin);

    await expectApiError(
      updateOrderStatus(order.orderId, { status: "IN PROCESS" }),
      "INVALID_TRANSITION"
    );
  });

  it("marks a pending order answered after replying in the chat", async () => {
    const order = await pickOrder("PENDING");
    await signInAs(ACCOUNTS.clientAdmin);
    await sendMessage(order.orderId, { message: "Use shade A3, please." });

    const updated = await updateOrderStatus(order.orderId, { status: "IN PROCESS" });

    expect(updated.status).toBe("IN PROCESS");
  });

  it("cannot reopen an order it has accepted", async () => {
    const order = await pickOrder("COMPLETED");
    await signInAs(ACCOUNTS.clientAdmin);

    await expectApiError(
      updateOrderStatus(order.orderId, { status: "IN PROCESS" }),
      "INVALID_TRANSITION"
    );
  });
});

describe("status changes by platform staff", () => {
  it.each([ACCOUNTS.admin, ACCOUNTS.employee])(
    "lets %s move an order to any working status",
    async (email) => {
      const order = await pickOrder("ASSIGNED");
      await signInAs(email);

      const completed = await updateOrderStatus(order.orderId, { status: "COMPLETED" });
      expect(completed.status).toBe("COMPLETED");
      expect(completed.completedAt).toBe(nowIso());

      const pending = await updateOrderStatus(order.orderId, { status: "PENDING" });
      expect(pending.status).toBe("PENDING");
      expect(pending.completedAt).toBeNull();
    }
  );

  it("rejects the status the order already has", async () => {
    const order = await pickOrder("IN PROCESS");

    await expectApiError(
      updateOrderStatus(order.orderId, { status: "IN PROCESS" }),
      "INVALID_TRANSITION"
    );
  });

  it("cannot put an order back to ASSIGNED", async () => {
    const order = await pickOrder("IN PROCESS");

    await expectApiError(
      updateOrderStatus(order.orderId, { status: "ASSIGNED" }),
      "INVALID_TRANSITION"
    );
  });

  it("cannot cancel through a status change", async () => {
    const order = await pickOrder("IN PROCESS");

    await expectApiError(
      updateOrderStatus(order.orderId, { status: "CANCELLED" }),
      "INVALID_TRANSITION"
    );
    expect(await getOrder(order.orderId)).toEqual(order);
  });

  it("must give carrier and tracking number for a courier delivery, like the service lab", async () => {
    const order = await pickOrder(
      "IN PROCESS",
      (candidate) => candidate.shipping.method === "courier"
    );

    await expectApiError(updateOrderStatus(order.orderId, { status: "DELIVERED" }), "VALIDATION");
  });

  it("resets the payout when a completed, paid order is reopened", async () => {
    const order = await pickOrder("COMPLETED", (candidate) => candidate.payout.status === "paid");

    const reopened = await updateOrderStatus(order.orderId, { status: "IN PROCESS" });

    expect(reopened.status).toBe("IN PROCESS");
    expect(reopened.completedAt).toBeNull();
    expect(reopened.payout).toEqual({ status: "unpaid", paidAt: null });
  });

  it("cannot change the status of a cancelled order", async () => {
    const order = await pickOrder("CANCELLED");

    for (const status of ["IN PROCESS", "PENDING", "DELIVERED", "COMPLETED"] as const) {
      await expectApiError(
        updateOrderStatus(order.orderId, { status, ...COURIER }),
        "INVALID_TRANSITION"
      );
    }
    expect(await getOrder(order.orderId)).toEqual(order);
  });
});

describe("cancelling an order", () => {
  const REASON = "Ordered twice by mistake";

  it.each(SERVICE_ACCOUNTS)("is not allowed for %s", async (email) => {
    const order = await pickOrder("ASSIGNED");
    await signInAs(email);

    await expectApiError(cancelOrder(order.orderId, { reason: REASON }), "UNAUTHORIZED");
    expect(await readAsAdmin(order.orderId)).toEqual(order);
  });

  it.each([ACCOUNTS.admin, ACCOUNTS.employee])("is allowed for %s", async (email) => {
    const order = await pickOrder("ASSIGNED");
    await signInAs(email);

    const cancelled = await cancelOrder(order.orderId, { reason: REASON });

    expect(cancelled.status).toBe("CANCELLED");
  });

  it("keeps the order on record with the reason and the time", async () => {
    const order = await pickOrder("IN PROCESS");
    advanceTime(HOUR_MS);
    await cancelOrder(order.orderId, { reason: `  ${REASON}  ` });

    const stored = await getOrder(order.orderId);

    expect(stored).toMatchObject({
      status: "CANCELLED",
      cancelReason: REASON,
      cancelledAt: nowIso(),
      updatedAt: nowIso(),
      completedAt: null,
    });
    expect(await listOrders()).toHaveLength(SEEDED_ORDERS);
  });

  it("refunds the payment without changing the amount that was paid", async () => {
    const order = await pickOrder("ASSIGNED");

    const cancelled = await cancelOrder(order.orderId, { reason: REASON });

    expect(cancelled.paymentInfo.refundId).toMatch(/^re_mock_[0-9a-f]{24}$/);
    expect(cancelled.paymentInfo.refundedAt).toBe(nowIso());
    expect(cancelled.paymentInfo).toMatchObject({
      amount: order.paymentInfo.amount,
      subtotal: order.paymentInfo.subtotal,
      transactionId: order.paymentInfo.transactionId,
    });
  });

  it("stays visible to both labs as a cancelled order", async () => {
    const order = await pickOrder("ASSIGNED");
    await cancelOrder(order.orderId, { reason: REASON });

    for (const email of [ACCOUNTS.clientAdmin, ACCOUNTS.serviceAdmin]) {
      await signInAs(email);
      expect((await getOrder(order.orderId)).status, email).toBe("CANCELLED");
    }
  });

  it("writes a cancelled entry with the reason to the activity log", async () => {
    const order = await pickOrder("PENDING");
    const admin = await signInAs(ACCOUNTS.admin);
    await cancelOrder(order.orderId, { reason: REASON });

    expect((await listOrderEvents(order.orderId)).at(-1)).toMatchObject({
      type: "cancelled",
      actorId: admin._id,
      actorRole: "admin",
      fromStatus: "PENDING",
      toStatus: "CANCELLED",
      note: REASON,
    });
  });

  it("notifies both labs", async () => {
    const order = await pickOrder("ASSIGNED");
    await cancelOrder(order.orderId, { reason: REASON });
    const title = `Order #${order.orderId} was cancelled`;

    for (const recipient of [ACCOUNTS.clientAdmin, ACCOUNTS.serviceAdmin, ACCOUNTS.employee]) {
      const received = await notificationsFor(recipient, order.orderId, title);
      expect(received, recipient).toHaveLength(1);
      expect(received[0].type).toBe("order_cancelled");
    }
    expect(await notificationsFor(ACCOUNTS.admin, order.orderId, title)).toHaveLength(0);
  });

  it("gives the service lab its capacity back", async () => {
    const order = await pickOrder("ASSIGNED");
    const capacityOf = async (): Promise<number | undefined> =>
      (await listLabs()).find((lab) => lab._id === order.serviceId)?.availableCapacity;
    const before = await capacityOf();

    await cancelOrder(order.orderId, { reason: REASON });

    expect(before).toBeDefined();
    expect(await capacityOf()).toBe((before ?? 0) + 1);
  });

  it("takes a delivered order out of the review period for good", async () => {
    const order = await pickOrder("DELIVERED");
    await cancelOrder(order.orderId, { reason: REASON });

    advanceTime(30 * 24 * HOUR_MS);

    expect((await readAsAdmin(order.orderId)).status).toBe("CANCELLED");
  });

  it("is refused for a completed order", async () => {
    const order = await pickOrder("COMPLETED");

    await expectApiError(cancelOrder(order.orderId, { reason: REASON }), "INVALID_TRANSITION");
    expect(await getOrder(order.orderId)).toEqual(order);
  });

  it("is refused for an order that is already cancelled, so nothing is refunded twice", async () => {
    const order = await pickOrder("ASSIGNED");
    const cancelled = await cancelOrder(order.orderId, { reason: REASON });
    advanceTime(HOUR_MS);

    await expectApiError(cancelOrder(order.orderId, { reason: "Again" }), "INVALID_TRANSITION");
    expect(await getOrder(order.orderId)).toEqual(cancelled);
  });

  it("needs a reason", async () => {
    const order = await pickOrder("ASSIGNED");

    await expect(cancelOrder(order.orderId, { reason: "   " })).rejects.toThrow(
      "Reason is required"
    );
    expect(await getOrder(order.orderId)).toEqual(order);
  });
});

describe("automatic completion of delivered orders", () => {
  /** A delivered order and the moment its review period ends. */
  async function pickDelivered(): Promise<{ order: Order; dueAt: number }> {
    const order = await pickOrder("DELIVERED");
    const { autoCompleteHours } = await getSettings();
    if (!order.deliveredAt) throw new Error("A delivered order has no delivery time");
    return { order, dueAt: Date.parse(order.deliveredAt) + autoCompleteHours * HOUR_MS };
  }

  it("uses the 72 hours of the seeded settings", async () => {
    await signInAs(ACCOUNTS.admin);

    expect((await getSettings()).autoCompleteHours).toBe(72);
  });

  it("leaves the order delivered until the review period is over", async () => {
    const { order, dueAt } = await pickDelivered();
    vi.setSystemTime(dueAt - 1);

    expect((await readAsAdmin(order.orderId)).status).toBe("DELIVERED");
  });

  it("completes the order once the review period is over", async () => {
    const { order, dueAt } = await pickDelivered();
    vi.setSystemTime(dueAt);

    const completed = await readAsAdmin(order.orderId);

    expect(completed.status).toBe("COMPLETED");
    expect(completed.deliveredAt).toBe(order.deliveredAt);
    expect(completed.payout).toEqual({ status: "unpaid", paidAt: null });
  });

  it("dates the completion at the end of the review period, not at the time of reading", async () => {
    const { order, dueAt } = await pickDelivered();
    vi.setSystemTime(dueAt + 10 * 24 * HOUR_MS);

    const completed = await readAsAdmin(order.orderId);

    expect(completed.completedAt).toBe(new Date(dueAt).toISOString());
    expect(completed.updatedAt).toBe(new Date(dueAt).toISOString());
  });

  it("logs an auto_completed entry made by the system", async () => {
    const { order, dueAt } = await pickDelivered();
    vi.setSystemTime(dueAt);
    await signInAs(ACCOUNTS.admin);

    const events = await listOrderEvents(order.orderId);

    expect(events.filter((event) => event.type === "auto_completed")).toEqual([
      expect.objectContaining({
        orderId: order.orderId,
        actorId: null,
        actorRole: null,
        fromStatus: "DELIVERED",
        toStatus: "COMPLETED",
      }),
    ]);
  });

  it("logs the completion only once, however often orders are read", async () => {
    const { order, dueAt } = await pickDelivered();
    vi.setSystemTime(dueAt);
    await signInAs(ACCOUNTS.admin);
    await listOrders();
    await getOrder(order.orderId);
    await listOrders();

    const events = await listOrderEvents(order.orderId);

    expect(events.filter((event) => event.type === "auto_completed")).toHaveLength(1);
  });

  it("notifies both labs and the platform", async () => {
    const { order, dueAt } = await pickDelivered();
    vi.setSystemTime(dueAt);
    const title = `Order #${order.orderId} completed`;

    for (const recipient of [ACCOUNTS.clientAdmin, ACCOUNTS.serviceAdmin, ACCOUNTS.admin]) {
      await signInAs(recipient);
      await listOrders();
      const received = await notificationsFor(recipient, order.orderId, title);
      expect(received, recipient).toHaveLength(1);
      expect(received[0].type).toBe("status_changed");
    }
  });

  it("completes every delivery that is due, whoever reads the orders", async () => {
    const delivered = (await listAllOrders()).filter((order) => order.status === "DELIVERED");
    expect(delivered.length).toBeGreaterThan(1);

    advanceTime(72 * HOUR_MS);
    await signInAs(ACCOUNTS.serviceAdmin);
    await listOrders();

    const after = await listAllOrders();
    expect(after.filter((order) => order.status === "DELIVERED")).toEqual([]);
    for (const order of delivered) {
      expect(after.find((candidate) => candidate.orderId === order.orderId)?.status).toBe(
        "COMPLETED"
      );
    }
  });

  it("follows the period the platform admin has set", async () => {
    const { order } = await pickDelivered();
    if (!order.deliveredAt) throw new Error("A delivered order has no delivery time");
    await saveSettings({
      autoCompleteHours: "1",
      rushFeePercent: "25",
      remakeWindowDays: "30",
      currency: "USD",
    });

    const completed = await getOrder(order.orderId);

    expect(completed.status).toBe("COMPLETED");
    expect(completed.completedAt).toBe(
      new Date(Date.parse(order.deliveredAt) + HOUR_MS).toISOString()
    );
  });

  it("does not touch an order the client lab declined in time", async () => {
    const { order, dueAt } = await pickDelivered();
    await signInAs(ACCOUNTS.clientAdmin);
    await updateOrderStatus(order.orderId, { status: "IN PROCESS" });
    vi.setSystemTime(dueAt + HOUR_MS);

    expect((await readAsAdmin(order.orderId)).status).toBe("IN PROCESS");
  });

  it("puts the completed order on the payout report", async () => {
    const { order, dueAt } = await pickDelivered();
    vi.setSystemTime(dueAt);
    await signInAs(ACCOUNTS.admin);

    const payoutOrders = await listPayoutOrders();

    expect(payoutOrders.map((candidate) => candidate.orderId)).toContain(order.orderId);
  });

  // Only the read functions complete overdue deliveries; updateOrderStatus skips that step.
  it("refuses a decline that arrives after the review period, without a read in between", async () => {
    const { order, dueAt } = await pickDelivered();
    vi.setSystemTime(dueAt + HOUR_MS);
    await signInAs(ACCOUNTS.clientAdmin);

    await expectApiError(
      updateOrderStatus(order.orderId, { status: "IN PROCESS" }),
      "INVALID_TRANSITION"
    );
  });
});

describe("payout", () => {
  const isUnpaid = (order: Order): boolean => order.payout.status === "unpaid";

  it.each([ACCOUNTS.employee, ...CLIENT_ACCOUNTS, ...SERVICE_ACCOUNTS])(
    "status cannot be set by %s",
    async (email) => {
      const order = await pickOrder("COMPLETED", isUnpaid);
      await signInAs(email);

      await expectApiError(setPayoutStatus(order.orderId, "paid"), "UNAUTHORIZED");
      expect((await readAsAdmin(order.orderId)).payout).toEqual({ status: "unpaid", paidAt: null });
    }
  );

  it("is marked paid by the platform admin, with the time", async () => {
    const order = await pickOrder("COMPLETED", isUnpaid);

    const paid = await setPayoutStatus(order.orderId, "paid");

    expect(paid.payout).toEqual({ status: "paid", paidAt: nowIso() });
    expect((await getOrder(order.orderId)).payout).toEqual({ status: "paid", paidAt: nowIso() });
  });

  it("can be set back to unpaid, which clears the time", async () => {
    const order = await pickOrder("COMPLETED", (candidate) => candidate.payout.status === "paid");

    const unpaid = await setPayoutStatus(order.orderId, "unpaid");

    expect(unpaid.payout).toEqual({ status: "unpaid", paidAt: null });
  });

  it.each(["ASSIGNED", "IN PROCESS", "PENDING", "DELIVERED", "CANCELLED"] as const)(
    "is refused for an order that is %s",
    async (status) => {
      const order = await pickOrder(status);

      await expectApiError(setPayoutStatus(order.orderId, "paid"), "VALIDATION");
      expect((await getOrder(order.orderId)).payout).toEqual(order.payout);
    }
  );

  it("is logged for platform staff only", async () => {
    const order = await pickOrder("COMPLETED", isUnpaid);
    const admin = await signInAs(ACCOUNTS.admin);
    await setPayoutStatus(order.orderId, "paid");

    for (const email of [ACCOUNTS.admin, ACCOUNTS.employee]) {
      await signInAs(email);
      expect((await listOrderEvents(order.orderId)).at(-1), email).toMatchObject({
        type: "payout_updated",
        actorId: admin._id,
        note: "paid",
      });
    }
    for (const email of [ACCOUNTS.clientAdmin, ACCOUNTS.serviceAdmin]) {
      await signInAs(email);
      const types = (await listOrderEvents(order.orderId)).map((event) => event.type);
      expect(types.length, email).toBeGreaterThan(0);
      expect(types, email).not.toContain("payout_updated");
    }
  });

  it("report lists every completed order for the platform admin", async () => {
    const completed = (await listAllOrders()).filter((order) => order.status === "COMPLETED");

    const payoutOrders = await listPayoutOrders();

    expect(payoutOrders.length).toBeGreaterThan(0);
    expect(payoutOrders).toEqual(completed);
  });

  it.each([ACCOUNTS.employee, ...CLIENT_ACCOUNTS, ...SERVICE_ACCOUNTS])(
    "report is closed to %s",
    async (email) => {
      await signInAs(email);

      await expectApiError(listPayoutOrders(), "UNAUTHORIZED");
    }
  );
});

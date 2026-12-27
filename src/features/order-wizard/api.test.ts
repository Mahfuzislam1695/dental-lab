import { describe, expect, it, vi } from "vitest";

import { logout } from "@/features/auth/api";
import { listDentists } from "@/features/dentists/api";
import { getLab, listLabs, updateLab } from "@/features/labs/api";
import { listNotifications } from "@/features/notifications/api";
import { cancelOrder, getOrder, listOrderEvents, listOrders } from "@/features/orders/api";
import { getEarliestDueDate, getTurnaroundDays } from "@/features/orders/due-date";
import type { OrderDraft, ServiceDraft } from "@/features/orders/schemas";
import { listPatients } from "@/features/patients/api";
import { listProducts, updateProduct } from "@/features/pricing/api";
import { saveSettings } from "@/features/settings/api";
import { listSpecifications } from "@/features/specifications/api";
import { DECLINED_CARD_NUMBER, TEST_CARD } from "@/lib/payment";
import { ARCH_CODES } from "@/lib/teeth";
import { ACCOUNTS, expectApiError, listAllOrders, signInAs } from "@/test/helpers";
import type { Product } from "@/types/product";

import { checkout, getQuote } from "./api";

const SEEDED_ORDERS = 27;
const CROWN_PRICE = 12_000;
const NIGHT_GUARD_PRICE = 9_000;
const DECLINED_CARD = { ...TEST_CARD, number: DECLINED_CARD_NUMBER };

const nowIso = (): string => new Date().toISOString();

/** A catalogue product by its stable key, as the signed-in user sees it. */
async function productByKey(key: string): Promise<Product> {
  const product = (await listProducts()).find((candidate) => candidate.key === key);
  if (!product) throw new Error(`The catalogue has no product "${key}"`);
  return product;
}

function service(product: Product, teethName: number): ServiceDraft {
  return { teethName, productId: product._id, serviceType: "", brand_type: "", note: "" };
}

/**
 * An order the signed-in client lab could place right now: two crowns for its
 * first patient and dentist, due on the earliest day the lab can deliver.
 */
async function buildDraft(overrides: Partial<OrderDraft> = {}): Promise<OrderDraft> {
  const [patient] = await listPatients();
  const [dentist] = await listDentists();
  const crown = await productByKey("crown");
  const serviceDetails = overrides.serviceDetails ?? [service(crown, 11), service(crown, 21)];
  const priority = overrides.priority ?? "standard";
  const turnaround = getTurnaroundDays(
    serviceDetails.map((detail) => detail.productId),
    await listProducts(),
    priority
  );

  return {
    patientId: patient._id,
    dentistId: dentist._id,
    prescriptionComments: "",
    labSpecificationId: "",
    files: [],
    dueDate: getEarliestDueDate(turnaround, new Date()),
    priority,
    shippingMethod: "courier",
    serviceDetails,
    crownAndBridged: [],
    dentalImplant: [],
    ...overrides,
  };
}

/** Signs in as the client lab admin and returns a draft that would go through. */
async function clientDraft(overrides: Partial<OrderDraft> = {}): Promise<OrderDraft> {
  await signInAs(ACCOUNTS.clientAdmin);
  return buildDraft(overrides);
}

/** Sets a service lab's capacity as the platform admin, who stays signed in. */
async function setCapacity(emailAddress: string, capacity: number): Promise<string> {
  const { _id } = await signInAs(emailAddress);
  await signInAs(ACCOUNTS.admin);
  const lab = await getLab(_id);
  await updateLab(_id, {
    firstName: lab.firstName,
    emailAddress: lab.emailAddress,
    contactNumber: lab.contactNumber,
    userRole: "serviceAdmin",
    labCapacity: String(capacity),
    status: lab.status,
    country: lab.country ?? "",
    stateName: lab.stateName ?? "",
    city: lab.city ?? "",
    zipCode: lab.zipCode ?? "",
  });
  return _id;
}

/** Asserts that a refused checkout left no order behind. */
async function expectNoNewOrder(): Promise<void> {
  expect(await listAllOrders()).toHaveLength(SEEDED_ORDERS);
}

describe("checkout", () => {
  it("stores the order as ASSIGNED for the lab that placed it", async () => {
    const lab = await signInAs(ACCOUNTS.clientAdmin);
    const draft = await buildDraft({ prescriptionComments: "Sensitive to nickel." });

    const order = await checkout({ draft, card: TEST_CARD });

    expect(order).toMatchObject({
      status: "ASSIGNED",
      labId: lab._id,
      userId: lab._id,
      userName: "clientAdmin",
      patientId: draft.patientId,
      dentistId: draft.dentistId,
      prescriptionComments: "Sensitive to nickel.",
      dueDate: draft.dueDate,
      priority: "standard",
      createdAt: nowIso(),
      updatedAt: nowIso(),
      deliveredAt: null,
      completedAt: null,
      cancelledAt: null,
      files: [],
      shipping: { method: "courier", carrier: "", trackingNumber: "", shippedAt: null },
      payout: { status: "unpaid", paidAt: null },
    });
    expect(await getOrder(order.orderId)).toEqual(order);
  });

  it("gives the order the next order number", async () => {
    const highest = Math.max(...(await listAllOrders()).map((order) => order.orderId));

    const first = await checkout({ draft: await clientDraft(), card: TEST_CARD });
    const second = await checkout({ draft: await clientDraft(), card: TEST_CARD });

    expect(first.orderId).toBe(highest + 1);
    expect(second.orderId).toBe(highest + 2);
  });

  it("copies the names of the patient and the dentist onto the order", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const [patient] = await listPatients();
    const [dentist] = await listDentists();

    const order = await checkout({ draft: await buildDraft(), card: TEST_CARD });

    expect(order.prescriptionDetails).toEqual({
      doctorName: dentist.name,
      patientFirstName: patient.firstName,
      patientLastName: patient.lastName,
    });
  });

  it("copies the chosen lab specification onto the order", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const [specification] = await listSpecifications();

    const order = await checkout({
      draft: await buildDraft({ labSpecificationId: specification._id }),
      card: TEST_CARD,
    });

    expect(order.labSpecification).toBe(specification.title);
    expect(order.labDescription).toBe(specification.description);
  });

  it("prices the order from the catalogue", async () => {
    const order = await checkout({ draft: await clientDraft(), card: TEST_CARD });

    expect(order.serviceDetails).toEqual([
      expect.objectContaining({
        teethName: 11,
        serviceName: "crown",
        productName: "Crown",
        unitPrice: CROWN_PRICE,
        detailForm: "crownBridge",
      }),
      expect.objectContaining({ teethName: 21, productName: "Crown", unitPrice: CROWN_PRICE }),
    ]);
    expect(order.paymentInfo).toMatchObject({
      subtotal: 2 * CROWN_PRICE,
      rushFee: 0,
      amount: 2 * CROWN_PRICE,
      currency: "USD",
    });
  });

  it("records the payment", async () => {
    const order = await checkout({ draft: await clientDraft(), card: TEST_CARD });

    expect(order.paymentInfo).toMatchObject({
      email: ACCOUNTS.clientAdmin,
      last4: "4242",
      paidAt: nowIso(),
      refundId: null,
      refundedAt: null,
    });
    expect(order.paymentInfo.transactionId).toMatch(/^pi_mock_[0-9a-f]{24}$/);
  });

  it("adds up different products, per tooth and per arch", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const crown = await productByKey("crown");
    const nightGuard = await productByKey("night-guard");
    const draft = await buildDraft({
      serviceDetails: [
        service(crown, 11),
        service(nightGuard, ARCH_CODES.upper),
        service(crown, 21),
      ],
    });

    const order = await checkout({ draft, card: TEST_CARD });

    expect(order.paymentInfo.subtotal).toBe(2 * CROWN_PRICE + NIGHT_GUARD_PRICE);
    expect(order.paymentInfo.amount).toBe(2 * CROWN_PRICE + NIGHT_GUARD_PRICE);
  });

  it("adds the rush fee for a rush order", async () => {
    const order = await checkout({
      draft: await clientDraft({ priority: "rush" }),
      card: TEST_CARD,
    });

    expect(order.priority).toBe("rush");
    expect(order.paymentInfo).toMatchObject({
      subtotal: 2 * CROWN_PRICE,
      rushFee: 6_000,
      amount: 30_000,
    });
  });

  it("takes the rush fee percentage from the platform settings", async () => {
    await signInAs(ACCOUNTS.admin);
    await saveSettings({
      autoCompleteHours: "72",
      rushFeePercent: "50",
      remakeWindowDays: "30",
      currency: "EUR",
    });

    const order = await checkout({
      draft: await clientDraft({ priority: "rush" }),
      card: TEST_CARD,
    });

    expect(order.paymentInfo).toMatchObject({
      subtotal: 2 * CROWN_PRICE,
      rushFee: CROWN_PRICE,
      amount: 3 * CROWN_PRICE,
      currency: "EUR",
    });
  });

  it("ignores a price the client sends along", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const crown = await productByKey("crown");
    const tampered = { ...service(crown, 11), unitPrice: 1, productName: "Free crown" };

    const order = await checkout({
      draft: await buildDraft({ serviceDetails: [tampered] }),
      card: TEST_CARD,
    });

    expect(order.serviceDetails[0]).toMatchObject({ unitPrice: CROWN_PRICE, productName: "Crown" });
    expect(order.paymentInfo.amount).toBe(CROWN_PRICE);
  });

  it("charges the catalogue price of the moment of ordering", async () => {
    await signInAs(ACCOUNTS.admin);
    const crown = await productByKey("crown");
    await updateProduct(crown._id, {
      name: crown.name,
      category: crown.category,
      unit: crown.unit,
      unitPrice: "150.50",
      turnaroundDays: String(crown.turnaroundDays),
      detailForm: crown.detailForm,
      active: true,
    });

    const order = await checkout({ draft: await clientDraft(), card: TEST_CARD });

    expect(order.serviceDetails[0].unitPrice).toBe(15_050);
    expect(order.paymentInfo.amount).toBe(30_100);
  });

  it("lets a client lab employee order for the lab", async () => {
    const lab = await signInAs(ACCOUNTS.clientAdmin);
    const employee = await signInAs(ACCOUNTS.clientEmployee);

    const order = await checkout({ draft: await buildDraft(), card: TEST_CARD });

    expect(order).toMatchObject({
      labId: lab._id,
      userId: employee._id,
      userName: "clientEmployee",
    });
    expect(order.paymentInfo.email).toBe(ACCOUNTS.clientEmployee);
  });

  it("writes a created entry to the activity log", async () => {
    const lab = await signInAs(ACCOUNTS.clientAdmin);

    const order = await checkout({ draft: await buildDraft(), card: TEST_CARD });

    expect(await listOrderEvents(order.orderId)).toEqual([
      expect.objectContaining({
        type: "created",
        actorId: lab._id,
        actorRole: "clientAdmin",
        toStatus: "ASSIGNED",
      }),
    ]);
  });

  it("notifies the service lab and the platform about the new order", async () => {
    const order = await checkout({
      draft: await clientDraft({ priority: "rush" }),
      card: TEST_CARD,
    });
    const about = (notification: { orderId: number }): boolean =>
      notification.orderId === order.orderId;

    for (const recipient of [
      ACCOUNTS.serviceAdmin,
      ACCOUNTS.serviceEmployee,
      ACCOUNTS.admin,
      ACCOUNTS.clientEmployee,
    ]) {
      await signInAs(recipient);
      expect((await listNotifications()).filter(about), recipient).toEqual([
        expect.objectContaining({
          type: "order_created",
          title: `New order #${order.orderId}`,
          body: `A rush order is due on ${order.dueDate}.`,
          readAt: null,
        }),
      ]);
    }
    for (const outsider of [ACCOUNTS.clientAdmin, ACCOUNTS.otherServiceAdmin]) {
      await signInAs(outsider);
      expect((await listNotifications()).filter(about), outsider).toEqual([]);
    }
  });

  it("shows the new order to the service lab without the patient or the price", async () => {
    const order = await checkout({ draft: await clientDraft(), card: TEST_CARD });
    await signInAs(ACCOUNTS.serviceAdmin);

    const seen = await getOrder(order.orderId);

    expect(seen.status).toBe("ASSIGNED");
    expect(seen.prescriptionDetails.patientLastName).toBe("");
    expect(seen.paymentInfo.amount).toBe(0);
  });
});

describe("assignment to a service lab", () => {
  /** Free capacity per service lab, by lab id. Read as the admin: only platform staff may list labs. */
  async function freeCapacity(): Promise<Map<string, number>> {
    await signInAs(ACCOUNTS.admin);
    const labs = (await listLabs()).filter((lab) => lab.userRole === "serviceAdmin");
    return new Map(labs.map((lab) => [lab._id, lab.availableCapacity ?? 0]));
  }

  it("picks the service lab with the most free capacity", async () => {
    const capacity = await freeCapacity();
    const [roomiest] = [...capacity].sort((a, b) => b[1] - a[1]);
    const service = await signInAs(ACCOUNTS.serviceAdmin);

    const order = await checkout({ draft: await clientDraft(), card: TEST_CARD });

    expect(capacity.size).toBe(2);
    expect(order.serviceId).toBe(roomiest[0]);
    expect(order.serviceId).toBe(service._id);
  });

  it("takes one unit of that lab's free capacity", async () => {
    const before = await freeCapacity();

    await signInAs(ACCOUNTS.clientAdmin);
    const order = await checkout({ draft: await buildDraft(), card: TEST_CARD });
    const after = await freeCapacity();

    expect(after.get(order.serviceId)).toBe((before.get(order.serviceId) ?? 0) - 1);
  });

  it("picks the other lab once it has more room", async () => {
    await setCapacity(ACCOUNTS.serviceAdmin, 0);
    const other = await signInAs(ACCOUNTS.otherServiceAdmin);

    const order = await checkout({ draft: await clientDraft(), card: TEST_CARD });

    expect(order.serviceId).toBe(other._id);
  });

  it("refuses the order when no service lab has room", async () => {
    await setCapacity(ACCOUNTS.serviceAdmin, 0);
    await setCapacity(ACCOUNTS.otherServiceAdmin, 0);

    await expectApiError(checkout({ draft: await clientDraft(), card: TEST_CARD }), "NO_CAPACITY");
    await expectNoNewOrder();
  });
});

describe("checkout refusals", () => {
  it("stores nothing when the card is declined", async () => {
    const draft = await clientDraft();

    await expectApiError(checkout({ draft, card: DECLINED_CARD }), "CARD_DECLINED");

    await expectNoNewOrder();
    await signInAs(ACCOUNTS.serviceAdmin);
    const fresh = (await listNotifications()).filter(
      (notification) => notification.createdAt === nowIso()
    );
    expect(fresh).toEqual([]);
  });

  it("does not use up an order number for a declined card", async () => {
    const highest = Math.max(...(await listAllOrders()).map((order) => order.orderId));
    const draft = await clientDraft();
    await expectApiError(checkout({ draft, card: DECLINED_CARD }), "CARD_DECLINED");

    const order = await checkout({ draft, card: TEST_CARD });

    expect(order.orderId).toBe(highest + 1);
  });

  it("stores nothing when the card number is invalid", async () => {
    const draft = await clientDraft();

    await expect(
      checkout({ draft, card: { ...TEST_CARD, number: "4242 4242 4242 4241" } })
    ).rejects.toThrow("Your card number is invalid.");
    await expectNoNewOrder();
  });

  it.each([ACCOUNTS.serviceAdmin, ACCOUNTS.serviceEmployee])(
    "does not let %s place an order",
    async (email) => {
      const draft = await clientDraft();
      await signInAs(email);

      await expectApiError(checkout({ draft, card: TEST_CARD }), "UNAUTHORIZED");
      await expectNoNewOrder();
    }
  );

  it("needs a session", async () => {
    const draft = await clientDraft();
    logout();

    await expectApiError(checkout({ draft, card: TEST_CARD }), "UNAUTHORIZED");
    await expectNoNewOrder();
  });

  it("rejects a due date before the earliest day the lab can deliver", async () => {
    const draft = await clientDraft();
    const dayBefore = getEarliestDueDate(4, new Date());

    expect(dayBefore < draft.dueDate).toBe(true);
    await expectApiError(
      checkout({ draft: { ...draft, dueDate: dayBefore }, card: TEST_CARD }),
      "VALIDATION"
    );
    await expectNoNewOrder();
  });

  it("accepts a later due date", async () => {
    const draft = await clientDraft();

    const order = await checkout({ draft: { ...draft, dueDate: "2026-06-30" }, card: TEST_CARD });

    expect(order.dueDate).toBe("2026-06-30");
  });

  it("allows the shorter rush deadline only for rush orders", async () => {
    const rush = await clientDraft({ priority: "rush" });
    const standard = await clientDraft();

    expect(rush.dueDate < standard.dueDate).toBe(true);
    await expectApiError(
      checkout({ draft: { ...standard, dueDate: rush.dueDate }, card: TEST_CARD }),
      "VALIDATION"
    );
    await expect(checkout({ draft: rush, card: TEST_CARD })).resolves.toMatchObject({
      dueDate: rush.dueDate,
    });
  });

  it("rejects an arch product ordered for a tooth", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const nightGuard = await productByKey("night-guard");
    const draft = await buildDraft({ serviceDetails: [service(nightGuard, 11)] });

    await expectApiError(checkout({ draft, card: TEST_CARD }), "VALIDATION");
    await expectNoNewOrder();
  });

  it("rejects a tooth product ordered for an arch", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const crown = await productByKey("crown");
    const draft = await buildDraft({ serviceDetails: [service(crown, ARCH_CODES.lower)] });

    await expectApiError(checkout({ draft, card: TEST_CARD }), "VALIDATION");
    await expectNoNewOrder();
  });

  it("rejects two services for the same tooth", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const crown = await productByKey("crown");
    const veneer = await productByKey("veneer");
    const draft = await buildDraft({ serviceDetails: [service(crown, 11), service(veneer, 11)] });

    await expectApiError(checkout({ draft, card: TEST_CARD }), "VALIDATION");
    await expectNoNewOrder();
  });

  it("stores tooth details for the ordered teeth", async () => {
    const draft = await clientDraft({
      crownAndBridged: [{ index: 0, teethName: 11, note: "Match the neighbouring tooth" }],
    });

    const order = await checkout({ draft, card: TEST_CARD });

    expect(order.crownAndBridged).toEqual([
      { index: 0, teethName: 11, note: "Match the neighbouring tooth" },
    ]);
  });

  it("rejects tooth details for a tooth that is not ordered", async () => {
    const draft = await clientDraft({ crownAndBridged: [{ index: 0, teethName: 36 }] });

    await expectApiError(checkout({ draft, card: TEST_CARD }), "VALIDATION");
    await expectNoNewOrder();
  });

  it("rejects two sets of details for the same tooth", async () => {
    const draft = await clientDraft({
      dentalImplant: [
        { index: 0, teethName: 11 },
        { index: 1, teethName: 11 },
      ],
    });

    await expectApiError(checkout({ draft, card: TEST_CARD }), "VALIDATION");
    await expectNoNewOrder();
  });

  it("rejects two services for the same arch", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const nightGuard = await productByKey("night-guard");
    const aligner = await productByKey("clear-aligner");
    const draft = await buildDraft({
      serviceDetails: [service(nightGuard, ARCH_CODES.upper), service(aligner, ARCH_CODES.upper)],
    });

    await expectApiError(checkout({ draft, card: TEST_CARD }), "VALIDATION");
    await expectNoNewOrder();
  });

  it("rejects a product that has been switched off", async () => {
    const draft = await clientDraft();
    await signInAs(ACCOUNTS.admin);
    const crown = await productByKey("crown");
    await updateProduct(crown._id, {
      name: crown.name,
      category: crown.category,
      unit: crown.unit,
      unitPrice: "120.00",
      turnaroundDays: String(crown.turnaroundDays),
      detailForm: crown.detailForm,
      active: false,
    });
    await signInAs(ACCOUNTS.clientAdmin);

    expect((await listProducts()).map((product) => product.key)).not.toContain("crown");
    await expectApiError(checkout({ draft, card: TEST_CARD }), "VALIDATION");
    await expectNoNewOrder();
  });

  it("rejects a product that does not exist", async () => {
    const draft = await clientDraft();
    const unknown = { ...draft.serviceDetails[0], productId: "0".repeat(24) };

    await expectApiError(
      checkout({ draft: { ...draft, serviceDetails: [unknown] }, card: TEST_CARD }),
      "VALIDATION"
    );
    await expectNoNewOrder();
  });

  it("rejects a patient or a dentist of another lab", async () => {
    await signInAs(ACCOUNTS.otherClientAdmin);
    const [foreignPatient] = await listPatients();
    const [foreignDentist] = await listDentists();
    const draft = await clientDraft();

    await expectApiError(
      checkout({ draft: { ...draft, patientId: foreignPatient._id }, card: TEST_CARD }),
      "VALIDATION"
    );
    await expectApiError(
      checkout({ draft: { ...draft, dentistId: foreignDentist._id }, card: TEST_CARD }),
      "VALIDATION"
    );
    await expectNoNewOrder();
  });

  it("rejects an order without services", async () => {
    const draft = await clientDraft();

    await expect(
      checkout({ draft: { ...draft, serviceDetails: [] }, card: TEST_CARD })
    ).rejects.toThrow("please add at least one service");
  });

  it("rejects a tooth number that does not exist", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const crown = await productByKey("crown");
    const draft = await buildDraft();

    await expect(
      checkout({ draft: { ...draft, serviceDetails: [service(crown, 19)] }, card: TEST_CARD })
    ).rejects.toThrow("Unknown tooth or arch");
  });
});

describe("monthly order limit of the plan", () => {
  const STARTER_ORDERS_PER_MONTH = 20;

  /**
   * Places orders as the client lab on the Starter plan, which has placed none
   * this month, until its monthly allowance is used up.
   */
  async function useUpAllowance(): Promise<OrderDraft> {
    await signInAs(ACCOUNTS.otherClientAdmin);
    const draft = await buildDraft();
    for (let placed = 0; placed < STARTER_ORDERS_PER_MONTH; placed++) {
      await checkout({ draft, card: TEST_CARD });
    }
    return draft;
  }

  it("refuses the order after the last one the plan allows this month", async () => {
    await signInAs(ACCOUNTS.otherClientAdmin);
    const before = (await listOrders()).length;
    const draft = await useUpAllowance();

    await expectApiError(checkout({ draft, card: TEST_CARD }), "PLAN_LIMIT");
    expect(await listOrders()).toHaveLength(before + STARTER_ORDERS_PER_MONTH);
  });

  it("does not count cancelled orders", async () => {
    const draft = await useUpAllowance();
    const [placed] = (await listOrders()).filter((order) => order.createdAt === nowIso());
    await signInAs(ACCOUNTS.admin);
    await cancelOrder(placed.orderId, { reason: "Ordered by mistake" });
    await signInAs(ACCOUNTS.otherClientAdmin);

    await expect(checkout({ draft, card: TEST_CARD })).resolves.toMatchObject({
      status: "ASSIGNED",
    });
  });

  it("starts again in the next calendar month", async () => {
    await useUpAllowance();
    vi.setSystemTime(new Date(2026, 3, 1, 9, 0, 0));
    await signInAs(ACCOUNTS.otherClientAdmin);

    await expect(checkout({ draft: await buildDraft(), card: TEST_CARD })).resolves.toMatchObject({
      status: "ASSIGNED",
    });
  });
});

describe("getQuote", () => {
  it("prices a draft without storing anything", async () => {
    const draft = await clientDraft({ priority: "rush" });

    const quote = await getQuote(draft);

    expect(quote).toEqual({
      lines: [
        {
          productId: draft.serviceDetails[0].productId,
          productName: "Crown",
          quantity: 2,
          unitPrice: CROWN_PRICE,
          total: 2 * CROWN_PRICE,
        },
      ],
      subtotal: 2 * CROWN_PRICE,
      rushFee: 6_000,
      total: 30_000,
    });
    await expectNoNewOrder();
  });

  it("quotes exactly what the checkout then charges", async () => {
    const draft = await clientDraft({ priority: "rush" });
    const quote = await getQuote(draft);

    const order = await checkout({ draft, card: TEST_CARD });

    expect(order.paymentInfo).toMatchObject({
      subtotal: quote.subtotal,
      rushFee: quote.rushFee,
      amount: quote.total,
    });
  });

  it("needs a session", async () => {
    const draft = await clientDraft();
    logout();

    await expectApiError(getQuote(draft), "UNAUTHORIZED");
  });

  it("is closed to service labs, which never see prices", async () => {
    const draft = await clientDraft();
    await signInAs(ACCOUNTS.serviceAdmin);

    await expectApiError(getQuote(draft), "UNAUTHORIZED");
  });
});

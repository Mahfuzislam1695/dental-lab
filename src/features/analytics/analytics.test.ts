import { describe, expect, it } from "vitest";

import type { Order, ServiceDetail } from "@/types/order";

import {
  averageTurnaroundDays,
  countByStatus,
  countOpenOrders,
  getMonthChange,
  onTimeRate,
  ordersPerMonth,
  revenuePerMonth,
  topServices,
} from "./analytics";

const NOW = new Date(2026, 11, 25, 12);

/** Local noon of a day, so month and day never shift with the time zone. */
const at = (year: number, month: number, day: number): string =>
  new Date(year, month - 1, day, 12).toISOString();

const service = (productName: string): ServiceDetail => ({
  teethName: 11,
  productId: productName,
  serviceName: productName.toLowerCase(),
  productName,
  unitPrice: 1000,
  detailForm: "none",
  serviceType: "",
  brand_type: "",
  note: "",
});

let nextId = 1;

function order(overrides: Partial<Order> & { amount?: number } = {}): Order {
  const { amount = 0, ...rest } = overrides;
  const orderId = nextId++;
  return {
    _id: `order-${orderId}`,
    orderId,
    status: "ASSIGNED",
    createdAt: at(2026, 12, 1),
    updatedAt: at(2026, 12, 1),
    userId: "user",
    userName: "clientAdmin",
    labId: "lab",
    serviceId: "service",
    patientId: "",
    dentistId: "",
    prescriptionDetails: { doctorName: "", patientFirstName: "", patientLastName: "" },
    prescriptionComments: "",
    labSpecification: "",
    labDescription: "",
    files: [],
    dueDate: "2026-12-31",
    priority: "standard",
    shipping: { method: "courier", carrier: "", trackingNumber: "", shippedAt: null },
    paymentInfo: {
      subtotal: amount,
      rushFee: 0,
      amount,
      currency: "USD",
      email: "",
      last4: "",
      transactionId: "",
      paidAt: "",
      refundId: null,
      refundedAt: null,
    },
    payout: { status: "unpaid", paidAt: null },
    deliveredAt: null,
    completedAt: null,
    cancelledAt: null,
    cancelReason: "",
    remakeOf: null,
    remakeReason: "",
    serviceDetails: [],
    crownAndBridged: [],
    dentalImplant: [],
    ...rest,
  };
}

describe("ordersPerMonth", () => {
  it("covers the last 6 months, oldest first, with empty months", () => {
    const result = ordersPerMonth(
      [
        order({ createdAt: at(2026, 12, 3) }),
        order({ createdAt: at(2026, 12, 20), status: "CANCELLED" }),
        order({ createdAt: at(2026, 9, 30) }),
        order({ createdAt: at(2026, 6, 30) }),
      ],
      NOW
    );
    expect(result.map((month) => month.key)).toEqual([
      "2026-07",
      "2026-08",
      "2026-09",
      "2026-10",
      "2026-11",
      "2026-12",
    ]);
    expect(result.map((month) => month.count)).toEqual([0, 0, 1, 0, 0, 2]);
    expect(result[0]).toMatchObject({ label: "Jul", name: "July 2026" });
  });

  it("crosses a year boundary", () => {
    const result = ordersPerMonth([order({ createdAt: at(2025, 12, 15) })], new Date(2026, 1, 10));
    expect(result.map((month) => month.key)).toEqual([
      "2025-09",
      "2025-10",
      "2025-11",
      "2025-12",
      "2026-01",
      "2026-02",
    ]);
    expect(result[3]?.count).toBe(1);
  });
});

describe("revenuePerMonth", () => {
  it("sums the charged amounts and leaves out cancelled orders", () => {
    const result = revenuePerMonth(
      [
        order({ createdAt: at(2026, 12, 3), amount: 12_050 }),
        order({ createdAt: at(2026, 12, 4), amount: 7_950 }),
        order({ createdAt: at(2026, 12, 5), amount: 99_900, status: "CANCELLED" }),
        order({ createdAt: at(2026, 11, 5), amount: 5_000 }),
      ],
      NOW
    );
    expect(result.map((month) => month.amount)).toEqual([0, 0, 0, 0, 5_000, 20_000]);
  });
});

describe("countByStatus", () => {
  it("lists every status, zero included", () => {
    const result = countByStatus([
      order({ status: "PENDING" }),
      order({ status: "PENDING" }),
      order({ status: "COMPLETED" }),
    ]);
    expect(result).toEqual([
      { status: "ASSIGNED", count: 0 },
      { status: "IN PROCESS", count: 0 },
      { status: "PENDING", count: 2 },
      { status: "DELIVERED", count: 0 },
      { status: "COMPLETED", count: 1 },
      { status: "CANCELLED", count: 0 },
    ]);
  });
});

describe("countOpenOrders", () => {
  it("leaves out completed and cancelled orders", () => {
    const orders = [
      order({ status: "ASSIGNED" }),
      order({ status: "DELIVERED" }),
      order({ status: "COMPLETED" }),
      order({ status: "CANCELLED" }),
    ];
    expect(countOpenOrders(orders)).toBe(2);
  });
});

describe("averageTurnaroundDays", () => {
  it("is null without completed orders", () => {
    expect(averageTurnaroundDays([order(), order({ status: "CANCELLED" })])).toBeNull();
  });

  it("averages creation to completion over completed orders", () => {
    const orders = [
      order({ status: "COMPLETED", createdAt: at(2026, 12, 1), completedAt: at(2026, 12, 3) }),
      order({ status: "COMPLETED", createdAt: at(2026, 12, 1), completedAt: at(2026, 12, 6) }),
      order({ status: "DELIVERED", createdAt: at(2026, 12, 1) }),
    ];
    expect(averageTurnaroundDays(orders)).toBe(3.5);
  });
});

describe("onTimeRate", () => {
  it("is null without completed orders", () => {
    expect(onTimeRate([order()])).toBeNull();
  });

  it("counts an order completed on its due date as on time", () => {
    const orders = [
      order({ status: "COMPLETED", dueDate: "2026-12-10", completedAt: at(2026, 12, 10) }),
      order({ status: "COMPLETED", dueDate: "2026-12-10", completedAt: at(2026, 12, 8) }),
      order({ status: "COMPLETED", dueDate: "2026-12-10", completedAt: at(2026, 12, 11) }),
      order({ status: "COMPLETED", dueDate: "2026-12-10", completedAt: at(2026, 12, 20) }),
    ];
    expect(onTimeRate(orders)).toBe(0.5);
  });
});

describe("topServices", () => {
  it("ranks products by units and keeps the top 5", () => {
    const orders = [
      order({ serviceDetails: [service("Crown"), service("Crown"), service("Bridge")] }),
      order({ serviceDetails: [service("Crown"), service("Veneer"), service("Implant")] }),
      order({ serviceDetails: [service("Bridge"), service("Night guard"), service("Inlay")] }),
    ];
    expect(topServices(orders)).toEqual([
      { productName: "Crown", units: 3 },
      { productName: "Bridge", units: 2 },
      { productName: "Implant", units: 1 },
      { productName: "Inlay", units: 1 },
      { productName: "Night guard", units: 1 },
    ]);
  });

  it("is empty without services", () => {
    expect(topServices([order()])).toEqual([]);
  });
});

describe("getMonthChange", () => {
  const bucket = (name: string, value: number) => ({ key: name, label: name, name, value });

  it("compares the latest month with the one before", () => {
    expect(getMonthChange([bucket("Oct", 2), bucket("Nov", 4), bucket("Dec", 7)])).toEqual({
      current: 7,
      previous: 4,
      previousName: "Nov",
    });
  });

  it("needs two months", () => {
    expect(getMonthChange([bucket("Dec", 7)])).toBeNull();
  });
});

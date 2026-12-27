import { describe, expect, it } from "vitest";

import type { Order, PayoutStatus } from "@/types/order";

import {
  filterPayoutOrders,
  getActualTotal,
  getCompletedAt,
  getPayoutTotal,
  getPayoutTotals,
  getTenPercent,
  groupByServiceLab,
  payoutToCsv,
  type PayoutCriteria,
} from "./payout";

const CLIENT_A = "client-a";
const CLIENT_B = "client-b";
const SERVICE_A = "service-a";
const SERVICE_B = "service-b";

const EVERYTHING: PayoutCriteria = { year: null, month: null, labId: null };

/** Noon, local time, as an ISO string; `month` counts from 1. */
function at(
  year: number,
  month: number,
  day: number,
  hour: number = 12,
  minute: number = 0
): string {
  return new Date(year, month - 1, day, hour, minute).toISOString();
}

interface OrderOptions {
  orderId?: number;
  amount?: number;
  labId?: string;
  serviceId?: string;
  completedAt?: string | null;
  updatedAt?: string;
  payout?: PayoutStatus;
  paidAt?: string | null;
}

/** A completed order; only the fields the payout report reads vary. */
function completedOrder({
  orderId = 1001,
  amount = 10_000,
  labId = CLIENT_A,
  serviceId = SERVICE_A,
  completedAt = at(2026, 2, 15),
  updatedAt = completedAt ?? at(2026, 2, 15),
  payout = "unpaid",
  paidAt = payout === "paid" ? at(2026, 2, 22) : null,
}: OrderOptions = {}): Order {
  return {
    _id: `order-${orderId}`,
    orderId,
    status: "COMPLETED",
    createdAt: at(2026, 1, 10),
    updatedAt,
    userId: labId,
    userName: "clientAdmin",
    labId,
    serviceId,
    patientId: "patient",
    dentistId: "dentist",
    prescriptionDetails: { doctorName: "Dr. A", patientFirstName: "Ava", patientLastName: "T" },
    prescriptionComments: "",
    labSpecification: "",
    labDescription: "",
    files: [],
    dueDate: "2026-02-20",
    priority: "standard",
    shipping: { method: "pickup", carrier: "", trackingNumber: "", shippedAt: null },
    paymentInfo: {
      subtotal: amount,
      rushFee: 0,
      amount,
      currency: "USD",
      email: "client@example.com",
      last4: "4242",
      transactionId: `pi_${orderId}`,
      paidAt: at(2026, 1, 10),
      refundId: null,
      refundedAt: null,
    },
    payout: { status: payout, paidAt },
    deliveredAt: null,
    completedAt,
    cancelledAt: null,
    cancelReason: "",
    remakeOf: null,
    remakeReason: "",
    serviceDetails: [],
    crownAndBridged: [],
    dentalImplant: [],
  };
}

const ids = (orders: Order[]): number[] => orders.map((order) => order.orderId);

describe("getCompletedAt", () => {
  it("is the time the order was completed", () => {
    const order = completedOrder({ completedAt: at(2026, 2, 15), updatedAt: at(2026, 3, 1) });

    expect(getCompletedAt(order)).toBe(at(2026, 2, 15));
  });

  it("falls back to the last update for an order without a completion time", () => {
    expect(getCompletedAt({ completedAt: null, updatedAt: at(2026, 3, 1) })).toBe(at(2026, 3, 1));
  });
});

describe("filterPayoutOrders", () => {
  const january = completedOrder({ orderId: 1, completedAt: at(2026, 1, 20) });
  const february = completedOrder({ orderId: 2, completedAt: at(2026, 2, 15) });
  const lastFebruary = completedOrder({ orderId: 3, completedAt: at(2025, 2, 15) });
  const otherLabs = completedOrder({
    orderId: 4,
    completedAt: at(2026, 2, 16),
    labId: CLIENT_B,
    serviceId: SERVICE_B,
  });
  const orders = [january, february, lastFebruary, otherLabs];

  it("keeps every order when no filter is set", () => {
    expect(filterPayoutOrders(orders, EVERYTHING)).toEqual(orders);
  });

  it("filters by the year of completion", () => {
    expect(ids(filterPayoutOrders(orders, { ...EVERYTHING, year: 2026 }))).toEqual([1, 2, 4]);
    expect(ids(filterPayoutOrders(orders, { ...EVERYTHING, year: 2025 }))).toEqual([3]);
    expect(filterPayoutOrders(orders, { ...EVERYTHING, year: 2024 })).toEqual([]);
  });

  it("filters by month within a year", () => {
    expect(ids(filterPayoutOrders(orders, { ...EVERYTHING, year: 2026, month: 2 }))).toEqual([
      2, 4,
    ]);
    expect(ids(filterPayoutOrders(orders, { ...EVERYTHING, year: 2026, month: 1 }))).toEqual([1]);
    expect(filterPayoutOrders(orders, { ...EVERYTHING, year: 2026, month: 3 })).toEqual([]);
  });

  it("matches that month of every year when only a month is set", () => {
    expect(ids(filterPayoutOrders(orders, { ...EVERYTHING, month: 2 }))).toEqual([2, 3, 4]);
  });

  it("matches a lab as the client lab or as the service lab of an order", () => {
    expect(ids(filterPayoutOrders(orders, { ...EVERYTHING, labId: CLIENT_B }))).toEqual([4]);
    expect(ids(filterPayoutOrders(orders, { ...EVERYTHING, labId: SERVICE_B }))).toEqual([4]);
    expect(ids(filterPayoutOrders(orders, { ...EVERYTHING, labId: SERVICE_A }))).toEqual([1, 2, 3]);
    expect(filterPayoutOrders(orders, { ...EVERYTHING, labId: "unknown" })).toEqual([]);
  });

  it("combines all three filters", () => {
    expect(ids(filterPayoutOrders(orders, { year: 2026, month: 2, labId: CLIENT_A }))).toEqual([2]);
  });

  it("dates an order by its completion, not by a later update", () => {
    const paidLater = completedOrder({
      orderId: 5,
      completedAt: at(2026, 2, 27),
      updatedAt: at(2026, 3, 6),
    });

    expect(ids(filterPayoutOrders([paidLater], { ...EVERYTHING, year: 2026, month: 2 }))).toEqual([
      5,
    ]);
    expect(filterPayoutOrders([paidLater], { ...EVERYTHING, year: 2026, month: 3 })).toEqual([]);
  });

  it("puts the first and the last minute of a year in the right year", () => {
    const newYear = completedOrder({ orderId: 6, completedAt: at(2026, 1, 1, 0, 0) });
    const newYearsEve = completedOrder({ orderId: 7, completedAt: at(2025, 12, 31, 23, 59) });

    expect(ids(filterPayoutOrders([newYear, newYearsEve], { ...EVERYTHING, year: 2026 }))).toEqual([
      6,
    ]);
    expect(
      ids(filterPayoutOrders([newYear, newYearsEve], { ...EVERYTHING, year: 2025, month: 12 }))
    ).toEqual([7]);
  });

  it("does not change the list it is given", () => {
    const copy = [...orders];
    filterPayoutOrders(orders, { year: 2026, month: 2, labId: CLIENT_A });

    expect(orders).toEqual(copy);
  });
});

describe("getPayoutTotal", () => {
  it("is zero for no orders", () => {
    expect(getPayoutTotal([])).toBe(0);
  });

  it("sums the amounts charged, in cents", () => {
    const orders = [
      completedOrder({ amount: 12_000 }),
      completedOrder({ amount: 30_150 }),
      completedOrder({ amount: 1 }),
    ];

    expect(getPayoutTotal(orders)).toBe(42_151);
  });

  it("stays exact where decimal amounts would drift", () => {
    // 0.10 + 0.20 is not 0.30 in floating point; 10 + 20 cents is 30.
    expect(getPayoutTotal([completedOrder({ amount: 10 }), completedOrder({ amount: 20 })])).toBe(
      30
    );
  });
});

describe("getTenPercent", () => {
  it("is a tenth of the total", () => {
    expect(getTenPercent(10_000)).toBe(1_000);
    expect(getTenPercent(0)).toBe(0);
  });

  it("rounds to whole cents, halves upwards", () => {
    expect(getTenPercent(12_344)).toBe(1_234);
    expect(getTenPercent(12_345)).toBe(1_235);
    expect(getTenPercent(12_346)).toBe(1_235);
    expect(getTenPercent(4)).toBe(0);
    expect(getTenPercent(5)).toBe(1);
  });
});

describe("getActualTotal", () => {
  it("is the total plus its ten percent", () => {
    expect(getActualTotal(10_000)).toBe(11_000);
    expect(getActualTotal(12_345)).toBe(13_580);
    expect(getActualTotal(0)).toBe(0);
  });
});

describe("getPayoutTotals", () => {
  it("is all zero for no orders", () => {
    expect(getPayoutTotals([])).toEqual({ total: 0, tenPercent: 0, actualTotal: 0 });
  });

  it("reports the total, its ten percent and their sum in whole cents", () => {
    const orders = [completedOrder({ amount: 12_000 }), completedOrder({ amount: 345 })];

    expect(getPayoutTotals(orders)).toEqual({
      total: 12_345,
      tenPercent: 1_235,
      actualTotal: 13_580,
    });
  });
});

describe("groupByServiceLab", () => {
  it("returns no lines for no orders", () => {
    expect(groupByServiceLab([])).toEqual([]);
  });

  it("makes one line per service lab with its number of orders and total", () => {
    const lines = groupByServiceLab([
      completedOrder({ serviceId: SERVICE_A, amount: 12_000 }),
      completedOrder({ serviceId: SERVICE_B, amount: 5_000 }),
      completedOrder({ serviceId: SERVICE_A, amount: 8_000, labId: CLIENT_B }),
    ]);

    expect(lines).toEqual([
      { labId: SERVICE_A, orderCount: 2, total: 20_000, paid: 0, unpaid: 20_000 },
      { labId: SERVICE_B, orderCount: 1, total: 5_000, paid: 0, unpaid: 5_000 },
    ]);
  });

  it("splits each lab's total into what is paid out and what is not", () => {
    const [line] = groupByServiceLab([
      completedOrder({ amount: 12_000, payout: "paid" }),
      completedOrder({ amount: 8_000, payout: "unpaid" }),
      completedOrder({ amount: 3_000, payout: "paid" }),
    ]);

    expect(line).toEqual({
      labId: SERVICE_A,
      orderCount: 3,
      total: 23_000,
      paid: 15_000,
      unpaid: 8_000,
    });
    expect(line.paid + line.unpaid).toBe(line.total);
  });

  it("lists the lab with the largest total first", () => {
    const lines = groupByServiceLab([
      completedOrder({ serviceId: SERVICE_A, amount: 1_000 }),
      completedOrder({ serviceId: SERVICE_B, amount: 9_000 }),
      completedOrder({ serviceId: "service-c", amount: 4_000 }),
      completedOrder({ serviceId: SERVICE_A, amount: 1_000 }),
    ]);

    expect(lines.map((line) => line.labId)).toEqual([SERVICE_B, "service-c", SERVICE_A]);
  });
});

describe("payoutToCsv", () => {
  const LAB_NAMES: Record<string, string> = {
    [CLIENT_A]: "Smile Dental Clinic",
    [CLIENT_B]: "Bright, Dental Care",
    [SERVICE_A]: "Precision Dental Lab",
    [SERVICE_B]: "=Crown Masters",
  };
  const labName = (labId: string): string => LAB_NAMES[labId] ?? "";

  const HEADER = "Order ID,Client lab,Service lab,Completed,Amount,Currency,Payout,Paid out on";

  it("writes only the header for no orders", () => {
    expect(payoutToCsv([], labName)).toBe(HEADER);
  });

  it("writes one row per order with lab names, date and amount", () => {
    const csv = payoutToCsv(
      [
        completedOrder({ orderId: 1001, amount: 12_050, completedAt: at(2026, 2, 5) }),
        completedOrder({
          orderId: 1002,
          amount: 9_000,
          completedAt: at(2026, 2, 15),
          payout: "paid",
          paidAt: at(2026, 2, 22),
        }),
      ],
      labName
    );

    expect(csv.split("\r\n")).toEqual([
      HEADER,
      "1001,Smile Dental Clinic,Precision Dental Lab,05 Feb 2026,120.50,USD,unpaid,",
      "1002,Smile Dental Clinic,Precision Dental Lab,15 Feb 2026,90.00,USD,paid,22 Feb 2026",
    ]);
  });

  it("quotes lab names with a comma and defuses names that look like a formula", () => {
    const csv = payoutToCsv(
      [completedOrder({ orderId: 1003, labId: CLIENT_B, serviceId: SERVICE_B })],
      labName
    );

    expect(csv.split("\r\n")[1]).toBe(
      '1003,"Bright, Dental Care",\'=Crown Masters,15 Feb 2026,100.00,USD,unpaid,'
    );
  });

  it("dates an order by its last update when it has no completion time", () => {
    const csv = payoutToCsv(
      [completedOrder({ completedAt: null, updatedAt: at(2026, 3, 9) })],
      labName
    );

    expect(csv.split("\r\n")[1]).toContain(",09 Mar 2026,");
  });
});

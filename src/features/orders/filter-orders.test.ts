import { describe, expect, it } from "vitest";

import type { Order } from "@/types/order";

import { filterOrders, getPatientName, isOrderFlag, isOrderSort } from "./filter-orders";

type OrderFields = Pick<
  Order,
  "orderId" | "status" | "priority" | "dueDate" | "updatedAt" | "prescriptionDetails"
>;

function order(fields: Partial<OrderFields> & { orderId: number }): Order {
  const base: OrderFields = {
    orderId: fields.orderId,
    status: "ASSIGNED",
    priority: "standard",
    dueDate: "2026-03-20",
    updatedAt: "2026-03-01T10:00:00.000Z",
    prescriptionDetails: { doctorName: "Dr. Who", patientFirstName: "Ann", patientLastName: "Lee" },
  };
  // Only the fields the filter reads are filled in.
  return { ...base, ...fields } as Order;
}

const TODAY = new Date(2026, 2, 11, 10);

const ALL = {
  status: "all",
  flag: "all",
  search: "",
  sort: "orderId",
  includePatient: true,
  today: TODAY,
} as const;

const ids = (orders: Order[]) => orders.map((entry) => entry.orderId);

describe("filterOrders", () => {
  const orders = [
    order({ orderId: 1003, status: "IN PROCESS", dueDate: "2026-03-05", priority: "rush" }),
    order({
      orderId: 1001,
      status: "COMPLETED",
      dueDate: "2026-03-01",
      prescriptionDetails: {
        doctorName: "Dr. Who",
        patientFirstName: "Zoe",
        patientLastName: "Adams",
      },
    }),
    order({ orderId: 1002, status: "CANCELLED", dueDate: "2026-03-30", priority: "rush" }),
  ];

  it("returns every order sorted by order number by default", () => {
    expect(ids(filterOrders(orders, ALL))).toEqual([1001, 1002, 1003]);
  });

  it("filters by status, including cancelled orders", () => {
    expect(ids(filterOrders(orders, { ...ALL, status: "CANCELLED" }))).toEqual([1002]);
  });

  it("keeps only rush orders", () => {
    expect(ids(filterOrders(orders, { ...ALL, flag: "rush" }))).toEqual([1002, 1003]);
  });

  it("keeps only orders past their due day that are still being worked on", () => {
    // 1001 is also past its due day, but it is completed.
    expect(ids(filterOrders(orders, { ...ALL, flag: "overdue" }))).toEqual([1003]);
  });

  it("searches the order number", () => {
    expect(ids(filterOrders(orders, { ...ALL, search: "1002" }))).toEqual([1002]);
  });

  it("searches first and last name of the patient, ignoring case", () => {
    expect(ids(filterOrders(orders, { ...ALL, search: "  zoe ad" }))).toEqual([1001]);
  });

  it("does not search patient names for service labs", () => {
    expect(filterOrders(orders, { ...ALL, search: "zoe", includePatient: false })).toEqual([]);
  });

  it("sorts by due date, earliest first", () => {
    expect(ids(filterOrders(orders, { ...ALL, sort: "dueDate" }))).toEqual([1001, 1003, 1002]);
  });

  it("sorts by patient name", () => {
    expect(ids(filterOrders(orders, { ...ALL, sort: "patientFirstName" }))[2]).toBe(1001);
  });

  it("falls back to the order number when a service lab asks for the patient sort", () => {
    expect(
      ids(filterOrders(orders, { ...ALL, sort: "patientFirstName", includePatient: false }))
    ).toEqual([1001, 1002, 1003]);
  });

  it("leaves the given list untouched", () => {
    filterOrders(orders, ALL);
    expect(ids(orders)).toEqual([1003, 1001, 1002]);
  });
});

describe("getPatientName", () => {
  it("joins first and last name", () => {
    expect(getPatientName(order({ orderId: 1 }))).toBe("Ann Lee");
  });

  it("is empty for the hidden prescription service labs receive", () => {
    expect(
      getPatientName(
        order({
          orderId: 1,
          prescriptionDetails: { doctorName: "", patientFirstName: "", patientLastName: "" },
        })
      )
    ).toBe("");
  });
});

describe("type guards", () => {
  it("accept known sorts and flags only", () => {
    expect(isOrderSort("dueDate")).toBe(true);
    expect(isOrderSort("price")).toBe(false);
    expect(isOrderFlag("overdue")).toBe(true);
    expect(isOrderFlag(undefined)).toBe(false);
  });
});

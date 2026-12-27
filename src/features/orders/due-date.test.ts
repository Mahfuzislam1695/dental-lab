import { describe, expect, it } from "vitest";

import type { OrderStatus } from "@/types/order";
import type { Product } from "@/types/product";

import { getEarliestDueDate, getTurnaroundDays, isOverdue } from "./due-date";

function product(id: string, turnaroundDays: number): Product {
  return {
    _id: id,
    key: id,
    name: id,
    category: "fixed",
    unit: "tooth",
    unitPrice: 10_000,
    turnaroundDays,
    detailForm: "none",
    active: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  };
}

const PRODUCTS = [
  product("crown", 5),
  product("implant", 10),
  product("guard", 4),
  product("fast", 1),
];

describe("getTurnaroundDays", () => {
  it("is the product's turnaround for a single product", () => {
    expect(getTurnaroundDays(["crown"], PRODUCTS, "standard")).toBe(5);
  });

  it("is the longest turnaround among the ordered products", () => {
    expect(getTurnaroundDays(["guard", "implant", "crown"], PRODUCTS, "standard")).toBe(10);
  });

  it("ignores products that were not ordered", () => {
    expect(getTurnaroundDays(["guard"], PRODUCTS, "standard")).toBe(4);
  });

  it("halves the turnaround for rush work, rounded up", () => {
    expect(getTurnaroundDays(["implant"], PRODUCTS, "rush")).toBe(5);
    expect(getTurnaroundDays(["crown"], PRODUCTS, "rush")).toBe(3);
    expect(getTurnaroundDays(["guard"], PRODUCTS, "rush")).toBe(2);
  });

  it("never drops below one day", () => {
    expect(getTurnaroundDays(["fast"], PRODUCTS, "rush")).toBe(1);
  });

  it("falls back to five days when none of the products is known", () => {
    expect(getTurnaroundDays(["gone"], PRODUCTS, "standard")).toBe(5);
    expect(getTurnaroundDays([], PRODUCTS, "standard")).toBe(5);
    expect(getTurnaroundDays(["gone"], PRODUCTS, "rush")).toBe(3);
  });

  it("uses the known products when only some are unknown", () => {
    expect(getTurnaroundDays(["gone", "guard"], PRODUCTS, "standard")).toBe(4);
  });
});

describe("getEarliestDueDate", () => {
  // March 2026: the 11th is a Wednesday, the 14th and 15th are the weekend.
  const wednesday = new Date(2026, 2, 11, 10, 0);
  const friday = new Date(2026, 2, 13, 16, 30);
  const saturday = new Date(2026, 2, 14, 9, 0);
  const sunday = new Date(2026, 2, 15, 9, 0);

  it("counts working days within one week", () => {
    expect(getEarliestDueDate(1, wednesday)).toBe("2026-03-12");
    expect(getEarliestDueDate(2, wednesday)).toBe("2026-03-13");
  });

  it("skips the weekend", () => {
    expect(getEarliestDueDate(3, wednesday)).toBe("2026-03-16");
    expect(getEarliestDueDate(5, wednesday)).toBe("2026-03-18");
    expect(getEarliestDueDate(1, friday)).toBe("2026-03-16");
  });

  it("skips every weekend of a long turnaround", () => {
    expect(getEarliestDueDate(10, wednesday)).toBe("2026-03-25");
    expect(getEarliestDueDate(12, wednesday)).toBe("2026-03-27");
  });

  it("starts counting on Monday for an order placed at the weekend", () => {
    expect(getEarliestDueDate(1, saturday)).toBe("2026-03-16");
    expect(getEarliestDueDate(1, sunday)).toBe("2026-03-16");
    expect(getEarliestDueDate(2, saturday)).toBe("2026-03-17");
  });

  it("crosses month and year ends", () => {
    expect(getEarliestDueDate(2, new Date(2026, 2, 31, 12, 0))).toBe("2026-04-02");
    expect(getEarliestDueDate(3, new Date(2026, 11, 30, 12, 0))).toBe("2027-01-04");
  });
});

describe("isOverdue", () => {
  const today = new Date(2026, 2, 11, 10, 0);

  it.each(["ASSIGNED", "IN PROCESS", "PENDING"] as const)(
    "is true for a %s order whose due day has passed",
    (status) => {
      expect(isOverdue({ dueDate: "2026-03-10", status }, today)).toBe(true);
    }
  );

  it("is false on the due day itself, until the day is over", () => {
    expect(isOverdue({ dueDate: "2026-03-11", status: "IN PROCESS" }, today)).toBe(false);
    expect(
      isOverdue({ dueDate: "2026-03-11", status: "IN PROCESS" }, new Date(2026, 2, 11, 23, 59))
    ).toBe(false);
    expect(
      isOverdue({ dueDate: "2026-03-11", status: "IN PROCESS" }, new Date(2026, 2, 12, 0, 0))
    ).toBe(true);
  });

  it("is false while the due day is still ahead", () => {
    expect(isOverdue({ dueDate: "2026-03-12", status: "ASSIGNED" }, today)).toBe(false);
    expect(isOverdue({ dueDate: "2027-01-01", status: "ASSIGNED" }, today)).toBe(false);
  });

  it("compares across month and year ends", () => {
    expect(isOverdue({ dueDate: "2025-12-31", status: "PENDING" }, today)).toBe(true);
    expect(isOverdue({ dueDate: "2026-02-28", status: "PENDING" }, today)).toBe(true);
  });

  it.each<OrderStatus>(["DELIVERED", "COMPLETED", "CANCELLED"])(
    "is never true for a %s order",
    (status) => {
      expect(isOverdue({ dueDate: "2026-01-01", status }, today)).toBe(false);
    }
  );
});

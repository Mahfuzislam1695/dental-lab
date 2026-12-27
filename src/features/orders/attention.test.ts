import { describe, expect, it } from "vitest";

import type { Order } from "@/types/order";

import {
  countDueWithin,
  describeDue,
  getAttentionItems,
  getDaysUntilDue,
  getDueDays,
} from "./attention";

const TODAY = new Date(2026, 5, 10);

function order(orderId: number, fields: Partial<Order>): Order {
  return {
    orderId,
    status: "IN PROCESS",
    priority: "standard",
    dueDate: "2026-06-30",
    ...fields,
  } as Order;
}

describe("getDaysUntilDue", () => {
  it("counts whole days and goes negative after the due day", () => {
    expect(getDaysUntilDue("2026-06-10", TODAY)).toBe(0);
    expect(getDaysUntilDue("2026-06-13", TODAY)).toBe(3);
    expect(getDaysUntilDue("2026-06-08", TODAY)).toBe(-2);
  });
});

describe("describeDue", () => {
  it("puts the due day in words", () => {
    expect(describeDue(order(1, { dueDate: "2026-06-10" }), TODAY)).toBe("Due today");
    expect(describeDue(order(1, { dueDate: "2026-06-11" }), TODAY)).toBe("Due tomorrow");
    expect(describeDue(order(1, { dueDate: "2026-06-15" }), TODAY)).toBe("Due in 5 days");
    expect(describeDue(order(1, { dueDate: "2026-06-09" }), TODAY)).toBe("1 day late");
    expect(describeDue(order(1, { dueDate: "2026-06-07" }), TODAY)).toBe("3 days late");
  });

  it("says nothing about orders that are no longer open", () => {
    expect(describeDue(order(1, { status: "COMPLETED", dueDate: "2026-06-01" }), TODAY)).toBe("");
  });
});

describe("getAttentionItems", () => {
  const orders = [
    order(1, {}),
    order(2, { priority: "rush" }),
    order(3, { dueDate: "2026-06-01" }),
    order(4, { status: "DELIVERED" }),
    order(5, { status: "ASSIGNED" }),
    order(6, { dueDate: "2026-06-12" }),
    order(7, { status: "COMPLETED", priority: "rush", dueDate: "2026-06-01" }),
  ];

  it("lists what a client lab should look at, most urgent first", () => {
    expect(
      getAttentionItems(orders, false, TODAY).map(({ order, reason }) => [order.orderId, reason])
    ).toEqual([
      [3, "overdue"],
      [4, "accept"],
      [2, "rush"],
      [6, "dueSoon"],
    ]);
  });

  it("asks a service lab to start assigned work instead of accepting deliveries", () => {
    expect(
      getAttentionItems(orders, true, TODAY).map(({ order, reason }) => [order.orderId, reason])
    ).toEqual([
      [3, "overdue"],
      [5, "start"],
      [2, "rush"],
      [6, "dueSoon"],
    ]);
  });
});

describe("getDueDays", () => {
  it("lists the coming days with the open orders due on each", () => {
    const days = getDueDays(
      [
        order(1, { dueDate: "2026-06-10" }),
        order(2, { dueDate: "2026-06-12" }),
        order(3, { dueDate: "2026-06-12" }),
        order(4, { dueDate: "2026-06-12", status: "DELIVERED" }),
      ],
      3,
      TODAY
    );
    expect(days.map(({ dateKey, count }) => [dateKey, count])).toEqual([
      ["2026-06-10", 1],
      ["2026-06-11", 0],
      ["2026-06-12", 2],
    ]);
  });
});

describe("countDueWithin", () => {
  it("counts open orders due in the coming days", () => {
    const orders = [
      order(1, { dueDate: "2026-06-10" }),
      order(2, { dueDate: "2026-06-17" }),
      order(3, { dueDate: "2026-06-18" }),
      order(4, { dueDate: "2026-06-09" }),
      order(5, { dueDate: "2026-06-12", status: "COMPLETED" }),
    ];
    expect(countDueWithin(orders, 7, TODAY)).toBe(2);
  });
});

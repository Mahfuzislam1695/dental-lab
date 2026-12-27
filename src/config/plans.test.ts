import { describe, expect, it } from "vitest";

import { PLAN_IDS, type PlanId } from "@/types/billing";

import { DEFAULT_PLAN_ID, getPlan, isLimitReached, PLANS } from "./plans";

describe("getPlan", () => {
  it.each(PLAN_IDS)("finds the %s plan", (id) => {
    expect(getPlan(id).id).toBe(id);
  });

  it("returns the limits of each plan", () => {
    expect(getPlan("starter")).toMatchObject({ monthlyPrice: 0, seats: 2, ordersPerMonth: 20 });
    expect(getPlan("pro")).toMatchObject({ monthlyPrice: 4900, seats: 10, ordersPerMonth: 200 });
    expect(getPlan("enterprise")).toMatchObject({
      monthlyPrice: 19900,
      seats: null,
      ordersPerMonth: null,
    });
  });

  it("throws for a plan that does not exist", () => {
    expect(() => getPlan("gold" as PlanId)).toThrow("Unknown plan: gold");
  });
});

describe("PLANS", () => {
  it("defines exactly one plan per plan id", () => {
    expect(PLANS.map((plan) => plan.id)).toEqual([...PLAN_IDS]);
  });

  it("prices every plan in whole cents", () => {
    for (const plan of PLANS) {
      expect(Number.isInteger(plan.monthlyPrice)).toBe(true);
      expect(plan.monthlyPrice).toBeGreaterThanOrEqual(0);
    }
  });

  it("starts new labs on the free plan", () => {
    expect(getPlan(DEFAULT_PLAN_ID).monthlyPrice).toBe(0);
  });
});

describe("isLimitReached", () => {
  it("is false below the limit", () => {
    expect(isLimitReached(2, 0)).toBe(false);
    expect(isLimitReached(2, 1)).toBe(false);
  });

  it("is true once the limit is used up", () => {
    expect(isLimitReached(2, 2)).toBe(true);
  });

  it("stays true above the limit", () => {
    expect(isLimitReached(2, 3)).toBe(true);
  });

  it("is always true for a limit of zero", () => {
    expect(isLimitReached(0, 0)).toBe(true);
  });

  it("is never reached when the limit is null (unlimited)", () => {
    expect(isLimitReached(null, 0)).toBe(false);
    expect(isLimitReached(null, 1_000_000)).toBe(false);
  });
});

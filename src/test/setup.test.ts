import { describe, expect, it } from "vitest";

import { getProfile } from "@/features/auth/api";
import { cancelOrder, listOrders } from "@/features/orders/api";
import { latency } from "@/lib/mock/latency";

import { advanceTime, HOUR_MS, TEST_NOW } from "./clock";
import { ACCOUNTS, expectApiError, signInAs } from "./helpers";

// Guards the assumptions every data layer test relies on, see ./setup.ts.
describe("test environment", () => {
  it("skips the simulated network delay", async () => {
    const started = performance.now();

    await latency(2_000);

    expect(performance.now() - started).toBeLessThan(500);
  });

  it("starts every test at the fixed clock", () => {
    expect(Date.now()).toBe(TEST_NOW.getTime());
    expect(new Date().getDay()).toBe(3);
  });

  it("keeps the clock still until a test moves it", async () => {
    await signInAs(ACCOUNTS.admin);
    await listOrders();
    expect(Date.now()).toBe(TEST_NOW.getTime());

    advanceTime(HOUR_MS);

    expect(Date.now()).toBe(TEST_NOW.getTime() + HOUR_MS);
  });

  it("starts every test with empty storage and nobody signed in", async () => {
    expect(localStorage.length).toBe(0);
    await expectApiError(getProfile(), "UNAUTHORIZED");
  });

  describe("the demo database", () => {
    it("can be changed by a test", async () => {
      await signInAs(ACCOUNTS.admin);
      const [open] = (await listOrders()).filter((order) => order.status === "ASSIGNED");

      await cancelOrder(open.orderId, { reason: "Changed by a test" });

      expect((await listOrders()).filter((order) => order.status === "CANCELLED")).toHaveLength(2);
    });

    it("is seeded afresh for the next test", async () => {
      await signInAs(ACCOUNTS.admin);

      expect((await listOrders()).filter((order) => order.status === "CANCELLED")).toHaveLength(1);
    });

    it("is the same seed every time", async () => {
      await signInAs(ACCOUNTS.admin);
      const first = await listOrders();
      localStorage.clear();
      await signInAs(ACCOUNTS.admin);

      expect(await listOrders()).toEqual(first);
    });
  });
});

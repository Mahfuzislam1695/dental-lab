import type { Plan, PlanId } from "@/types/billing";

/**
 * Subscription plans offered to labs. Prices and limits are placeholders:
 * set them to the real commercial terms before going live.
 */
export const PLANS: readonly Plan[] = [
  {
    id: "starter",
    name: "Starter",
    description: "For small labs getting started.",
    monthlyPrice: 0,
    seats: 2,
    ordersPerMonth: 20,
    features: ["Up to 2 employee accounts", "20 orders per month", "Order chat and file sharing"],
  },
  {
    id: "pro",
    name: "Pro",
    description: "For growing labs with a full team.",
    monthlyPrice: 4900,
    seats: 10,
    ordersPerMonth: 200,
    features: [
      "Up to 10 employee accounts",
      "200 orders per month",
      "Analytics and CSV export",
      "3D scan viewer",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    description: "For lab groups that need no limits.",
    monthlyPrice: 19900,
    seats: null,
    ordersPerMonth: null,
    features: ["Unlimited employee accounts", "Unlimited orders", "Everything in Pro"],
  },
];

/** The plan new labs start on. */
export const DEFAULT_PLAN_ID: PlanId = "starter";

export function getPlan(id: PlanId): Plan {
  const plan = PLANS.find((candidate) => candidate.id === id);
  if (!plan) throw new Error(`Unknown plan: ${id}`);
  return plan;
}

/** True when `used` has reached a plan limit; `null` limits are never reached. */
export function isLimitReached(limit: number | null, used: number): boolean {
  return limit !== null && used >= limit;
}

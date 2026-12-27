import type { Plan, PlanCapability, PlanId } from "@/types/billing";

/**
 * The plans a fresh installation starts with. Prices and limits are
 * placeholders: the platform admin sets the real commercial terms on the
 * "Plans" page, and the stored plans are what the app then uses.
 */
export const PLANS: readonly Plan[] = [
  {
    id: "starter",
    name: "Starter",
    description: "For small labs getting started.",
    monthlyPrice: 0,
    seats: 2,
    ordersPerMonth: 20,
    capabilities: [],
    features: ["Up to 2 employee accounts", "20 orders per month", "Order chat and file sharing"],
  },
  {
    id: "pro",
    name: "Pro",
    description: "For growing labs with a full team.",
    monthlyPrice: 4900,
    seats: 10,
    ordersPerMonth: 200,
    capabilities: ["analytics", "csvExport", "scanViewer"],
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
    capabilities: ["analytics", "csvExport", "scanViewer"],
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

/** What each capability is called on the pricing page and in upgrade prompts. */
export const CAPABILITY_LABELS: Record<PlanCapability, string> = {
  analytics: "Analytics",
  csvExport: "CSV export",
  scanViewer: "3D scan viewer",
};

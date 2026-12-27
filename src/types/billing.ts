export const PLAN_IDS = ["starter", "pro", "enterprise"] as const;

export type PlanId = (typeof PLAN_IDS)[number];

/** A subscription plan a lab can be on. Defined in `src/config/plans.ts`. */
export interface Plan {
  id: PlanId;
  name: string;
  description: string;
  /** Price per month in cents. */
  monthlyPrice: number;
  /** Employee accounts a lab may have; `null` means unlimited. */
  seats: number | null;
  /** Orders a client lab may place per calendar month; `null` means unlimited. */
  ordersPerMonth: number | null;
  features: string[];
}

/** The plan a lab is on. Every lab has exactly one. */
export interface Subscription {
  _id: string;
  /** `_id` of the lab account. */
  labId: string;
  planId: PlanId;
  startedAt: string;
  /** Start of the month being billed. */
  currentPeriodStart: string;
  currentPeriodEnd: string;
}

/** A charge for a subscription period. */
export interface Invoice {
  _id: string;
  /** Human readable sequential number. */
  invoiceNo: number;
  labId: string;
  planId: PlanId;
  /** Amount charged in cents. */
  amount: number;
  currency: string;
  last4: string;
  periodStart: string;
  periodEnd: string;
  createdAt: string;
}

/** A lab's plan with how much of it is used right now. */
export interface BillingOverview {
  subscription: Subscription;
  plan: Plan;
  seatsUsed: number;
  ordersThisMonth: number;
  invoices: Invoice[];
}
